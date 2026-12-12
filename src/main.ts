import "./styles/main.css";
import {
  collections,
  linkedTitles,
  validateNotes,
  type Collection,
  type Note,
} from "./domain/notes";
import { Atlas } from "./visualization/atlas";
import { initialNotes } from "./content/starter-notes";

const STORAGE = "constellation.v1";
const TIMER = "constellation.focus.v1";
const app = document.querySelector<HTMLDivElement>("#app")!;
let notes = initialNotes();
let storageProblem = "";
try {
  const stored = localStorage.getItem(STORAGE);
  if (stored) {
    const parsed: unknown = JSON.parse(stored);
    if (validateNotes(parsed)) notes = parsed;
    else
      storageProblem =
        "Saved data could not be read. Import a backup to recover your atlas.";
  }
} catch {
  storageProblem =
    "Browser storage is unavailable. Export your work before closing.";
}
let selected = notes[0]?.id ?? "";
let view: "atlas" | "notes" | "spark" | "focus" = "atlas";
let activeCollection: Collection | null = null;
let search = "";
let graph: Atlas | undefined;
let toastTimer: ReturnType<typeof setTimeout>;
let timerEnd = 0;
let remaining = 25 * 60;
let completed = 0;
try {
  const saved = JSON.parse(localStorage.getItem(TIMER) ?? "{}");
  if (Number.isFinite(saved.end) && Number.isFinite(saved.remaining)) {
    timerEnd = saved.end;
    remaining = Math.max(0, Math.min(25 * 60, saved.remaining));
    completed =
      Number.isInteger(saved.completed) && saved.completed >= 0
        ? saved.completed
        : 0;
  }
} catch {
  /* Focus sessions can run in memory when storage is unavailable. */
}
const escape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
const icon = (name: string) =>
  ({
    atlas: "✧",
    notes: "▤",
    spark: "✳",
    focus: "◷",
    arrow: "↗",
    plus: "+",
    search: "⌕",
  })[name] ?? name;
function toast(message: string) {
  const el = document.querySelector<HTMLElement>("#toast")!;
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("visible"), 4200);
}
function persist(): boolean {
  try {
    if (storageProblem) throw new Error("Storage needs recovery");
    localStorage.setItem(STORAGE, JSON.stringify(notes));
    return true;
  } catch {
    storageProblem ||= "Changes are in memory. Export a backup before closing.";
    toast(storageProblem);
    return false;
  }
}
function linksFor(note: Note) {
  return notes.filter(
    (other) =>
      other.id !== note.id &&
      (linkedTitles(note.body).some(
        (t) => t.toLowerCase() === other.title.toLowerCase(),
      ) ||
        linkedTitles(other.body).some(
          (t) => t.toLowerCase() === note.title.toLowerCase(),
        )),
  );
}
function linkCount() {
  return notes.reduce(
    (n, note) =>
      n +
      linkedTitles(note.body).filter((title) =>
        notes.some(
          (other) => other.title.toLowerCase() === title.toLowerCase(),
        ),
      ).length,
    0,
  );
}
function visibleNotes() {
  return notes.filter(
    (note) =>
      (!activeCollection || note.collection === activeCollection) &&
      `${note.title} ${note.body} ${note.tags.join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
}
function select(id: string) {
  selected = id;
  if (view === "notes") view = "atlas";
  render();
}
function inline(text: string) {
  return escape(text)
    .replace(/\[\[([^\]\n]+)\]\]/g, (_, title: string) => {
      const note = notes.find(
        (n) => escape(n.title).toLowerCase() === title.toLowerCase(),
      );
      return note
        ? `<button class="wiki" data-note="${escape(note.id)}">${title}<span>↗</span></button>`
        : `<span class="unresolved" title="Create this note to connect it">${title}</span>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}
function markdown(body: string) {
  let inList = false;
  let output = "";
  for (const line of body.split("\n")) {
    if (line.startsWith("- ")) {
      if (!inList) {
        output += "<ul>";
        inList = true;
      }
      output += `<li>${inline(line.slice(2))}</li>`;
      continue;
    }
    if (inList) {
      output += "</ul>";
      inList = false;
    }
    if (line.startsWith("# ")) output += `<h3>${inline(line.slice(2))}</h3>`;
    else if (line.startsWith("## "))
      output += `<h4>${inline(line.slice(3))}</h4>`;
    else if (line.trim()) output += `<p>${inline(line)}</p>`;
  }
  return output + (inList ? "</ul>" : "");
}
function notePanel() {
  const note = notes.find((n) => n.id === selected);
  if (!note)
    return '<aside class="inspector empty"><span class="empty-symbol">✧</span><h2>A little room to think.</h2><p>Create your first note to start a constellation.</p><button class="primary" data-action="new">+ New note</button></aside>';
  const linked = linksFor(note);
  return `<aside class="inspector"><div class="inspector-bar"><span>ON YOUR MIND</span><button class="icon-button" data-action="edit" aria-label="Edit selected note">↗</button></div>
    <div class="note-heading"><span class="eyebrow" style="--accent:${collections[note.collection].color}"><i></i>${collections[note.collection].name}</span><h2>${escape(note.title)}</h2><div class="tags">${note.tags.map((tag) => `<span>#${escape(tag)}</span>`).join("")}</div></div>
    <div class="note-body">${markdown(note.body)}</div>
    <div class="connections"><div class="section-label">CONNECTED NOTES <span>${linked.length.toString().padStart(2, "0")}</span></div>${linked.map((other) => `<button class="connected-note" data-note="${other.id}"><i style="background:${collections[other.collection].color}"></i><span>${escape(other.title)}</span>↗</button>`).join("") || '<p class="muted">Add [[a note title]] to make a connection.</p>'}</div>
    <div class="note-footer"><span>${new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(note.updated)}</span><button class="text-button" data-action="export-note">Export .md ↓</button><button class="text-button" data-action="edit">Edit note ↗</button></div></aside>`;
}
function atlasView() {
  const shown = activeCollection
    ? notes.filter((n) => n.collection === activeCollection)
    : notes;
  return `<div class="workspace"><section class="map-panel"><div class="map-heading"><div><span class="eyebrow">A LITTLE SPACE FOR BIG IDEAS</span><h2>Your knowledge has a shape.</h2><p>Follow a thread. Find your next idea.</p></div><span class="live-label"><i></i>Living atlas</span></div>
    <div class="graph" id="graph"><div class="map-vignette"></div><div class="graph-empty" ${shown.length ? "hidden" : ""}>This collection is waiting for its first note.</div></div>
    <div class="map-legend">${Object.entries(collections)
      .map(
        ([key, col]) =>
          `<button class="legend-item ${activeCollection === key ? "active" : ""}" data-collection="${key}"><i style="background:${col.color}"></i>${col.name}</button>`,
      )
      .join("")}</div>
    <div class="map-toolbar"><span>Drag to explore <b>·</b> Scroll to zoom</span><div><button class="icon-button" data-action="zoom-out" aria-label="Zoom out">−</button><button class="icon-button" data-action="reset-map" aria-label="Fit constellation">⊙</button><button class="icon-button" data-action="zoom-in" aria-label="Zoom in">+</button><span class="toolbar-divider"></span><button class="icon-button" data-action="motion" aria-label="Pause constellation animation">Ⅱ</button></div></div>
    <div class="accessible-notes"><label for="graph-note">Select a note</label><select id="graph-note"><option value="">Choose a note…</option>${shown.map((n) => `<option value="${n.id}" ${n.id === selected ? "selected" : ""}>${escape(n.title)}</option>`).join("")}</select></div></section>${notePanel()}</div>
    <button class="discovery-card" data-action="discover"><span class="discovery-icon">✳</span><span><strong>A fresh perspective is one connection away.</strong><small>Pair two notes and turn a spark into something you can build.</small></span><span class="discovery-link">Enter Spark lab <b>↗</b></span></button>`;
}
function notesView() {
  const filtered = visibleNotes();
  return `<div class="notes-view"><div class="view-intro"><div><span class="eyebrow">YOUR PERSONAL LIBRARY</span><h2>Keep what makes you think.</h2></div><span class="muted">${filtered.length} notes</span></div><div class="note-grid">${filtered.map((note) => `<button class="note-card" data-note="${note.id}" style="--accent:${collections[note.collection].color}"><span class="eyebrow"><i></i>${collections[note.collection].name}</span><h3>${escape(note.title)}</h3><p>${escape(note.body.replace(/\[\[|\]\]|#/g, "").slice(0, 140))}…</p><footer><span>${linksFor(note).length} connections</span><span>↗</span></footer></button>`).join("") || '<div class="empty"><h2>No notes here yet.</h2><p>Try another search or create a note.</p><button class="primary" data-action="new">+ New note</button></div>'}</div></div>`;
}
function sparkView() {
  const options = notes
    .map((n) => `<option value="${n.id}">${escape(n.title)}</option>`)
    .join("");
  return `<section class="spark-view"><div class="view-intro"><div><span class="eyebrow">SPARK LAB</span><h2>Good ideas meet here.</h2><p>Two notes. One unexpected direction.</p></div><span class="lab-symbol">✳</span></div><div class="mixer"><div class="mixer-input"><span class="eyebrow">START WITH A THOUGHT</span><label for="spark-a">First note</label><select id="spark-a">${options}</select></div><span class="mix-cross">+</span><div class="mixer-input"><span class="eyebrow">ADD A DIFFERENT PERSPECTIVE</span><label for="spark-b">Second note</label><select id="spark-b">${options}</select></div></div><div class="mix-actions"><span>Uses a local idea template. Your notes stay in your browser.</span><button class="secondary" data-action="shuffle">⇄ Surprise me</button><button class="primary" data-action="mix">Find a spark ✳</button></div><div id="spark-result" class="spark-placeholder"><span>✧</span><p>Interesting things happen<br>between disciplines.</p></div></section>`;
}
function focusView() {
  return `<section class="focus-view"><span class="eyebrow">MAKE ROOM FOR ONE THING</span><h2>A small session.<br>A little further.</h2><label for="focus-note">What are you thinking about?</label><select id="focus-note"><option value="">An open space to think</option>${notes.map((n) => `<option value="${n.id}" ${n.id === selected ? "selected" : ""}>${escape(n.title)}</option>`).join("")}</select><div class="timer-orbit"><span class="orbit-dot"></span><div class="timer" id="timer">25<span>:</span>00</div><span class="timer-label">FOCUS SESSION</span></div><div class="timer-actions"><button class="secondary" data-action="reset-timer">Reset</button><button class="primary" data-action="timer" id="timer-toggle">${timerEnd ? "Pause session" : "Start session"} ↗</button></div><p class="muted" id="focus-progress">${completed} completed sessions in this browser</p><button class="text-button" data-action="capture">Capture a thought +</button></section>`;
}
function render() {
  graph?.destroy();
  graph = undefined;
  const titles = {
    atlas: "My atlas",
    notes: "All notes",
    spark: "Spark lab",
    focus: "Focus space",
  };
  app.innerHTML = `<aside class="sidebar"><a class="brand" href="#" aria-label="Constellation home"><span class="brand-mark">✳</span><span>constellation<small>A SPACE TO CONNECT</small></span></a><div class="workspace-name"><span class="avatar">C</span><div>Chiheb’s space<small>Personal workspace</small></div></div><span class="nav-heading">WORKSPACE</span><nav aria-label="Workspace">${(["atlas", "notes", "spark", "focus"] as const).map((key) => `<button class="nav-item ${view === key && !activeCollection ? "active" : ""}" data-view="${key}"><span class="nav-icon">${icon(key)}</span>${titles[key]}${key === "notes" ? `<small>${notes.length}</small>` : key === "spark" ? '<span class="new-dot"></span>' : ""}</button>`).join("")}</nav><div class="collection-heading"><span class="nav-heading">COLLECTIONS</span><span>${Object.keys(collections).length}</span></div><nav aria-label="Collections">${Object.entries(
    collections,
  )
    .map(
      ([key, collection]) =>
        `<button class="collection-item ${activeCollection === key ? "active" : ""}" data-collection="${key}"><i style="background:${collection.color}"></i>${collection.name}<small>${notes.filter((note) => note.collection === key).length}</small></button>`,
    )
    .join(
      "",
    )}</nav><button class="import-button" data-action="import">↥ <span>Import your notes<small>Markdown or atlas backup</small></span></button><div class="sidebar-bottom"><div class="storage-status"><i class="${storageProblem ? "warning-dot" : ""}"></i>${storageProblem ? "Export to protect changes" : "Saved in this browser"}<small>Your atlas. Yours to keep.</small></div><button class="text-button" data-action="export">Export atlas ↗</button><button class="about-button" data-action="about" aria-label="About Constellation">?</button></div></aside>
    <main><header class="topbar"><span class="breadcrumb">Workspace <span>/</span> <strong>${titles[view]}</strong></span><div class="topbar-actions"><label class="search-box"><span>⌕</span><input id="search" placeholder="Find a thought…" aria-label="Search notes" value="${escape(search)}" autocomplete="off"><kbd>/</kbd></label><button class="primary" data-action="new">+ <span>New note</span></button></div></header><div class="main-content"><div class="page-heading"><div><div class="heading-line"><span class="eyebrow">YOUR IDEAS, CONNECTED</span><span class="heading-star">✦</span></div><h1>${activeCollection ? collections[activeCollection].name : titles[view]}<span class="title-dot">.</span></h1></div><div class="atlas-stats"><div><strong>${notes.length.toString().padStart(2, "0")}</strong><span>notes</span></div><i></i><div><strong>${linkCount().toString().padStart(2, "0")}</strong><span>links</span></div><i></i><div><strong>${new Set(notes.map((n) => n.collection)).size.toString().padStart(2, "0")}</strong><span>collections</span></div></div></div><div id="search-results" class="search-results" hidden></div>${view === "atlas" ? atlasView() : view === "notes" ? notesView() : view === "spark" ? sparkView() : focusView()}<div class="mobile-data-actions"><button class="text-button" data-action="import">Import notes ↑</button><button class="text-button" data-action="export">Export atlas ↓</button><button class="text-button" data-action="about">About</button></div><footer class="page-footer"><span>A thought today. A possibility tomorrow.</span><span>Made for a curious mind <span class="footer-star">✧</span></span></footer></div></main><div id="toast" class="toast" role="status"></div><dialog id="dialog"></dialog><input type="file" id="import-file" accept=".md,.markdown,.json" multiple hidden>`;
  if (view === "atlas") {
    const shown = activeCollection
      ? notes.filter((n) => n.collection === activeCollection)
      : notes;
    graph = new Atlas(
      document.querySelector("#graph")!,
      shown,
      selected,
      select,
      search,
    );
  }
  if (view === "spark" && notes.length > 1)
    (document.querySelector("#spark-b") as HTMLSelectElement).selectedIndex = 1;
  app.onclick = handleClick;
  document.querySelector("#search")!.addEventListener("input", (event) => {
    search = (event.target as HTMLInputElement).value;
    graph?.filter(search);
    if (view === "notes") {
      const focus = (event.target as HTMLInputElement).selectionStart;
      render();
      const input = document.querySelector<HTMLInputElement>("#search")!;
      input.focus();
      input.setSelectionRange(focus, focus);
    } else showSearch();
  });
  document.querySelector("#graph-note")?.addEventListener("change", (event) => {
    const id = (event.target as HTMLSelectElement).value;
    if (id) select(id);
  });
  document
    .querySelector("#import-file")!
    .addEventListener("change", importFiles);
  const dialog = document.querySelector<HTMLDialogElement>("#dialog")!;
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  updateTimer();
}
function showSearch() {
  const container = document.querySelector<HTMLElement>("#search-results")!;
  container.hidden = !search.trim();
  const filtered = visibleNotes();
  container.innerHTML = filtered.length
    ? filtered
        .map(
          (note) =>
            `<button data-note="${note.id}"><i style="background:${collections[note.collection].color}"></i>${escape(note.title)}<span>↗</span></button>`,
        )
        .join("")
    : "<p>No matching notes. Try a different thought.</p>";
}
function showDialog(html: string) {
  const dialog = document.querySelector<HTMLDialogElement>("#dialog")!;
  dialog.innerHTML = html;
  dialog.showModal();
  return dialog;
}
function editor(note?: Note) {
  const dialog = showDialog(
    `<form id="note-form"><div class="dialog-heading"><span class="eyebrow">${note ? "KEEP THE THOUGHT GOING" : "EVERY CONSTELLATION STARTS SOMEWHERE"}</span><button type="button" class="icon-button" data-action="close" aria-label="Close editor">×</button></div><h2>${note ? "Edit your note." : "A new thought."}</h2><label for="note-title">Title</label><input id="note-title" name="title" required maxlength="160" placeholder="What’s on your mind?" value="${escape(note?.title ?? "")}"><div class="form-row"><div><label for="note-collection">Collection</label><select id="note-collection" name="collection">${Object.entries(
      collections,
    )
      .map(
        ([key, col]) =>
          `<option value="${key}" ${key === (note?.collection ?? activeCollection ?? "engineering") ? "selected" : ""}>${col.name}</option>`,
      )
      .join(
        "",
      )}</select></div><div><label for="note-tags">Tags, separated by commas</label><input id="note-tags" name="tags" value="${escape(note?.tags.join(", ") ?? "")}" placeholder="ideas, experiments"></div></div><label for="note-body">Your note <small>Markdown and [[note links]] welcome</small></label><textarea id="note-body" name="body" maxlength="200000" rows="9" placeholder="One idea. A few connections. Somewhere to begin.">${escape(note?.body ?? "")}</textarea><p id="form-error" class="form-error" role="alert"></p><div class="dialog-footer">${note ? '<button type="button" class="text-button danger" data-action="delete">Delete note</button>' : '<span class="muted">Stored in this browser</span>'}<button type="submit" class="primary">Save note ↗</button></div></form>`,
  );
  dialog.querySelector("form")!.onsubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const title = String(data.get("title")).trim();
    const duplicate = notes.some(
      (other) =>
        other.id !== note?.id &&
        other.title.toLowerCase() === title.toLowerCase(),
    );
    if (!title || duplicate) {
      dialog.querySelector("#form-error")!.textContent = duplicate
        ? "A note with this title already exists. Choose a unique title."
        : "Give your note a title.";
      return;
    }
    if (note && note.title !== title) {
      notes = notes.map((other) => ({
        ...other,
        body: other.body.replace(
          /\[\[([^\]\n]+)\]\]/g,
          (full, linked: string) =>
            linked.trim().toLowerCase() === note.title.toLowerCase()
              ? `[[${title}]]`
              : full,
        ),
      }));
    }
    const next: Note = {
      id: note?.id ?? crypto.randomUUID(),
      title,
      body: String(data.get("body")),
      tags: String(data.get("tags"))
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean)
        .slice(0, 12),
      collection: String(data.get("collection")) as Collection,
      updated: Date.now(),
    };
    notes = note
      ? notes.map((other) => (other.id === note.id ? next : other))
      : [...notes, next];
    selected = next.id;
    const saved = persist();
    dialog.close();
    render();
    if (saved) toast("A thought worth keeping. Note saved.");
  };
}
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function importFiles(event: Event) {
  const files = [...((event.target as HTMLInputElement).files ?? [])];
  if (!files.length) return;
  try {
    if (files.length > 100 || files.some((file) => file.size > 2_000_000))
      throw new Error("Import up to 100 files, each smaller than 2 MB.");
    const staged = [...notes];
    for (const file of files) {
      const content = await file.text();
      if (file.name.endsWith(".json")) {
        const data = JSON.parse(content);
        const incoming: unknown = Array.isArray(data) ? data : data.notes;
        if (!validateNotes(incoming))
          throw new Error("This file is not a valid atlas backup.");
        for (const note of incoming) {
          const existing = staged.find(
            (n) =>
              n.id === note.id ||
              n.title.toLowerCase() === note.title.toLowerCase(),
          );
          if (!existing) staged.push(note);
          else if (existing.body !== note.body)
            throw new Error(
              `“${note.title}” already exists with different content. Rename it before importing.`,
            );
        }
      } else if (/\.(md|markdown)$/i.test(file.name)) {
        const title = file.name
          .replace(/\.(md|markdown)$/i, "")
          .slice(0, 160)
          .trim();
        if (!title || content.length > 200000)
          throw new Error(
            "A Markdown file has an invalid title or is too long.",
          );
        if (staged.some((n) => n.title.toLowerCase() === title.toLowerCase()))
          throw new Error(
            `“${title}” already exists. Rename the file before importing.`,
          );
        staged.push({
          id: crypto.randomUUID(),
          title,
          body: content,
          tags: ["imported"],
          collection: activeCollection ?? "engineering",
          updated: Date.now(),
        });
      } else throw new Error("Choose Markdown notes or a JSON atlas backup.");
    }
    if (!validateNotes(staged))
      throw new Error(
        "The atlas supports up to 2,000 notes with unique titles.",
      );
    const added = staged.length - notes.length;
    notes = staged;
    if (added) selected = notes.at(-1)!.id;
    storageProblem = "";
    const saved = persist();
    render();
    if (saved) toast(`${added} notes added to your constellation.`);
  } catch (error) {
    toast(
      error instanceof Error
        ? error.message
        : "Import failed. Your notes are unchanged.",
    );
  } finally {
    (event.target as HTMLInputElement).value = "";
  }
}
function mix() {
  const a = notes.find(
    (n) =>
      n.id === (document.querySelector("#spark-a") as HTMLSelectElement).value,
  );
  const b = notes.find(
    (n) =>
      n.id === (document.querySelector("#spark-b") as HTMLSelectElement).value,
  );
  if (!a || !b || a.id === b.id) {
    toast("Pick two different notes to discover a connection.");
    return;
  }
  const body = `# The intersection\n\nCombine [[${a.title}]] with [[${b.title}]] in one small, interactive prototype.\n\n## A starting point\n${a.body.split("\n").find((line) => line.trim() && !line.startsWith("#")) ?? a.title}\n\n## A different perspective\n${b.body.split("\n").find((line) => line.trim() && !line.startsWith("#")) ?? b.title}\n\n## Your first experiment\n- Choose one person who would use this.\n- Sketch one interaction that joins both ideas.\n- Build a version you can try in twenty-five minutes.\n- Write down what surprised you.\n\n## Success looks like\nSomeone can explain what the connection helps them do, after trying the prototype.\n\nThis brief was assembled locally from your notes using a template.`;
  const result = document.querySelector<HTMLElement>("#spark-result")!;
  result.className = "spark-result";
  result.innerHTML = `<div><span class="eyebrow">A POSSIBLE DIRECTION</span><h3>${escape(a.title)}<br><span>meets</span> ${escape(b.title)}</h3></div><div class="spark-body">${markdown(body)}</div><button class="primary" id="keep-spark">Keep this spark +</button>`;
  result.querySelector("#keep-spark")!.addEventListener("click", () => {
    let title = `${a.title} × ${b.title}`.slice(0, 150);
    let suffix = 2;
    const base = title;
    while (notes.some((n) => n.title.toLowerCase() === title.toLowerCase()))
      title = `${base} (${suffix++})`;
    const note: Note = {
      id: crypto.randomUUID(),
      title,
      body,
      collection: "creative",
      tags: ["spark", "prototype"],
      updated: Date.now(),
    };
    notes.push(note);
    selected = note.id;
    view = "atlas";
    activeCollection = null;
    const saved = persist();
    render();
    if (saved) toast("Spark saved. Give it a little room to grow.");
  });
}
function saveTimer() {
  try {
    localStorage.setItem(
      TIMER,
      JSON.stringify({ end: timerEnd, remaining, completed }),
    );
  } catch {
    /* Timer continues for this open tab. */
  }
}
function updateTimer() {
  if (timerEnd) {
    remaining = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
    if (!remaining) {
      timerEnd = 0;
      completed++;
      saveTimer();
      toast("Session complete. Capture one thing you learned.");
      const btn = document.querySelector("#timer-toggle");
      if (btn) btn.textContent = "Start another session ↗";
    }
  }
  const timer = document.querySelector("#timer");
  if (timer)
    timer.innerHTML = `${Math.floor(remaining / 60)
      .toString()
      .padStart(
        2,
        "0",
      )}<span>:</span>${(remaining % 60).toString().padStart(2, "0")}`;
  const progress = document.querySelector("#focus-progress");
  if (progress)
    progress.textContent = `${completed} completed sessions in this browser`;
  document
    .querySelector(".timer-orbit")
    ?.classList.toggle("ticking", !!timerEnd);
}
function handleClick(event: MouseEvent) {
  const el = (event.target as HTMLElement).closest<HTMLElement>(
    "button, a.brand",
  );
  if (!el) return;
  if (el.matches(".brand")) {
    event.preventDefault();
    view = "atlas";
    activeCollection = null;
    render();
    return;
  }
  if (el.dataset.note) {
    select(el.dataset.note);
    return;
  }
  if (el.dataset.view) {
    view = el.dataset.view as typeof view;
    activeCollection = null;
    search = "";
    render();
    return;
  }
  if (el.dataset.collection) {
    const key = el.dataset.collection as Collection;
    activeCollection = activeCollection === key ? null : key;
    if (view !== "notes") view = "atlas";
    if (
      activeCollection &&
      notes.find((n) => n.id === selected)?.collection !== key
    )
      selected = notes.find((n) => n.collection === key)?.id ?? "";
    render();
    return;
  }
  const action = el.dataset.action;
  if (action === "new" || action === "capture") {
    const focusId =
      document.querySelector<HTMLSelectElement>("#focus-note")?.value;
    editor();
    const focusNote = notes.find((note) => note.id === focusId);
    if (action === "capture" && focusNote)
      document.querySelector<HTMLTextAreaElement>("#note-body")!.value =
        `Related to [[${focusNote.title}]]\n\nWhat I learned\n\n`;
  }
  if (action === "edit") editor(notes.find((n) => n.id === selected));
  if (action === "close")
    document.querySelector<HTMLDialogElement>("#dialog")!.close();
  if (action === "delete") {
    const note = notes.find((n) => n.id === selected)!;
    const dialog = showDialog(
      `<div class="dialog-heading"><span class="eyebrow">REMOVE A NOTE</span><button class="icon-button" data-action="close" aria-label="Close confirmation">×</button></div><h2>Delete this thought?</h2><p>“${escape(note.title)}” will be removed. References in other notes will appear as unlinked text.</p><div class="dialog-footer"><button class="secondary" data-action="edit">Keep editing</button><button class="primary" data-action="confirm-delete">Delete note</button></div>`,
    );
    dialog
      .querySelector('[data-action="confirm-delete"]')!
      .addEventListener("click", () => {
        notes = notes.filter((n) => n.id !== note.id);
        selected = notes[0]?.id ?? "";
        const saved = persist();
        dialog.close();
        render();
        if (saved) toast("Note removed.");
      });
  }
  if (action === "export")
    download(
      "constellation-atlas.json",
      JSON.stringify({ version: 1, notes }, null, 2),
      "application/json",
    );
  if (action === "export-note") {
    const note = notes.find((n) => n.id === selected)!;
    download(
      `${note.title.replace(/[^\p{L}\p{N} ._-]/gu, "_")}.md`,
      note.body,
      "text/markdown",
    );
  }
  if (action === "import")
    document.querySelector<HTMLInputElement>("#import-file")!.click();
  if (action === "reset-map") graph?.reset();
  if (action === "zoom-in") graph?.scale(1.2);
  if (action === "zoom-out") graph?.scale(0.8);
  if (action === "motion") {
    const running = graph?.toggle();
    el.textContent = running ? "Ⅱ" : "▷";
    el.setAttribute(
      "aria-label",
      running
        ? "Pause constellation animation"
        : "Resume constellation animation",
    );
  }
  if (action === "discover") {
    view = "spark";
    activeCollection = null;
    render();
  }
  if (action === "shuffle") {
    if (notes.length < 2) {
      toast("Add two notes to start mixing ideas.");
      return;
    }
    const a = document.querySelector<HTMLSelectElement>("#spark-a")!,
      b = document.querySelector<HTMLSelectElement>("#spark-b")!;
    a.selectedIndex = Math.floor(Math.random() * notes.length);
    b.selectedIndex =
      (a.selectedIndex + 1 + Math.floor(Math.random() * (notes.length - 1))) %
      notes.length;
    mix();
  }
  if (action === "mix") mix();
  if (action === "timer") {
    if (timerEnd) {
      remaining = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
      timerEnd = 0;
    } else {
      if (!remaining) remaining = 25 * 60;
      timerEnd = Date.now() + remaining * 1000;
    }
    saveTimer();
    el.textContent = timerEnd ? "Pause session" : "Resume session ↗";
    updateTimer();
  }
  if (action === "reset-timer") {
    timerEnd = 0;
    remaining = 25 * 60;
    saveTimer();
    render();
  }
  if (action === "about")
    showDialog(
      `<div class="dialog-heading"><span class="eyebrow">A SPACE TO CONNECT</span><button class="icon-button" data-action="close" aria-label="Close about">×</button></div><h2>Constellation Studio.</h2><p>An original, local knowledge workspace built for Chiheb. Explore notes, connect ideas, and turn a connection into a small experiment.</p><p>Inspired by linked-note practices in Kepano’s MIT-licensed vault, discovered through a post by @rvaniaaaa. Interface, implementation and starter notes created for this project.</p><p><a href="https://x.com/rvaniaaaa/status/2131729676854874304" target="_blank" rel="noopener noreferrer">Original post ↗</a> · <a href="https://github.com/kepano/kepano-obsidian" target="_blank" rel="noopener noreferrer">Kepano’s vault ↗</a></p><p>Notes are saved in this browser on this address. Export an atlas backup before clearing browser data. The initial notes are editable examples. Spark lab uses a local template.</p>`,
    );
}
window.addEventListener("keydown", (event) => {
  const editing = ["INPUT", "TEXTAREA", "SELECT"].includes(
    (event.target as HTMLElement).tagName,
  );
  if (
    event.key === "/" &&
    !editing &&
    !document.querySelector("dialog[open]")
  ) {
    event.preventDefault();
    document.querySelector<HTMLInputElement>("#search")!.focus();
  }
  if (event.key === "Escape") {
    search = "";
    graph?.filter("");
    const input = document.querySelector<HTMLInputElement>("#search");
    if (input) input.value = "";
    showSearch();
  }
});
render();
if (storageProblem) toast(storageProblem);
setInterval(updateTimer, 500);
