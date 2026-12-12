export const collections = {
  engineering: { name: "Engineering", color: "#aaa0ef" },
  ai: { name: "AI & research", color: "#79c6bc" },
  product: { name: "Product thinking", color: "#e5b56e" },
  creative: { name: "Creative practice", color: "#dc93b3" },
} as const;
export type Collection = keyof typeof collections;
export interface Note {
  id: string;
  title: string;
  body: string;
  collection: Collection;
  tags: string[];
  updated: number;
}
const seeds: [string, Collection, string[], string][] = [
  [
    "Build things that feel alive",
    "creative",
    ["interaction", "craft"],
    "# A little life goes a long way\n\nThe best tools invite you to explore. A quiet motion, a surprising connection, an interaction that feels good.\n\n## Try this\n- Make feedback immediate.\n- Give motion a purpose.\n- Let people make something of their own.\n\nConnect this with [[Generative systems]] and [[Small bets, real feedback]].",
  ],
  [
    "A second brain for builders",
    "engineering",
    ["knowledge", "systems"],
    "# Capture → connect → create\n\nKeep one idea per note. Use your own words. Connect it to something you already understand.\n\nA useful note ends with a question or a next action.\n\n## Start somewhere\n[[Build things that feel alive]] is the creative direction. [[Small bets, real feedback]] is the working method. [[Local-first software]] is the foundation.",
  ],
  [
    "Local-first software",
    "engineering",
    ["privacy", "systems"],
    "# Your work belongs with you\n\nA tool should let you create without an account. Keep storage understandable and make export a first-class action.\n\n## Design constraints\n- Save changes locally.\n- Explain where the data lives.\n- Offer a portable backup.\n\nBrowser storage is convenient, but clearing site data removes it. Export important work.\n\nRelated to [[A second brain for builders]] and [[Security as a design material]].",
  ],
  [
    "Generative systems",
    "creative",
    ["interaction", "code"],
    "# Rules create possibilities\n\nStart with a small set of rules. Change one parameter. Observe what emerges.\n\n## A sketch to build\nTurn a collection of notes into a living map. Use colour for topics, distance for relationships, and motion for discovery.\n\nSee [[Creative coding rituals]] and [[Graph thinking]].",
  ],
  [
    "Graph thinking",
    "engineering",
    ["knowledge", "code"],
    "# Relationships are the interface\n\nA list answers what exists. A graph helps you ask what connects.\n\nMake every visible relationship explainable. A link should lead to a note someone can actually read.\n\n## Open question\nHow can [[Semantic search]] help us discover connections while keeping the author in control?\n\nExplore [[A second brain for builders]] and [[Generative systems]].",
  ],
  [
    "AI with a paper trail",
    "ai",
    ["evidence", "systems"],
    "# Show the source\n\nAn answer becomes useful when you can follow its evidence.\n\nFor a research assistant, keep the source, the observation, and the interpretation together.\n\n## A prototype\nBuild a reading tool that reveals which passage supports each claim.\n\nConnect [[Semantic search]], [[Security as a design material]] and [[Small bets, real feedback]].",
  ],
  [
    "Semantic search",
    "ai",
    ["knowledge", "code"],
    "# Search for meaning\n\nEmbeddings can place related text close together. Similarity suggests a connection. Read both notes before treating that connection as evidence.\n\n## First experiment\nCompare a keyword baseline with an embedding model on ten questions you actually ask.\n\nSee [[Graph thinking]] and [[AI with a paper trail]].",
  ],
  [
    "Small bets, real feedback",
    "product",
    ["experiments", "craft"],
    "# A useful thing this week\n\nChoose one person, one recurring problem, and one complete interaction. Build that path end to end.\n\n## The loop\n- Write down the hypothesis.\n- Make the smallest usable version.\n- Watch someone use it.\n- Keep the surprise.\n\nTry [[The one-person product lab]] or [[Build things that feel alive]].",
  ],
  [
    "Security as a design material",
    "engineering",
    ["privacy", "evidence"],
    "# Make the safe path feel natural\n\nPermissions, visible sources, and understandable data ownership shape how a tool feels.\n\n## A question worth exploring\nWhat would a developer tool look like if every action carried a readable receipt?\n\nBuild on [[Local-first software]] and [[AI with a paper trail]].",
  ],
  [
    "Creative coding rituals",
    "creative",
    ["craft", "experiments"],
    "# Make a small strange thing\n\nGive yourself twenty-five minutes. Choose a constraint. Make one thing move. Save the result, including what surprised you.\n\n## Constraints to try\n- Two colours.\n- One repeating shape.\n- One input that changes everything.\n\nMix [[Generative systems]] with [[Deep work, small sessions]].",
  ],
  [
    "The one-person product lab",
    "product",
    ["experiments", "systems"],
    "# Build a practice\n\nKeep a small shelf of ideas, a workbench for active experiments, and a record of what you learned.\n\nPick a project when you can describe its first useful interaction.\n\nStart with [[Small bets, real feedback]], [[A second brain for builders]] and [[Deep work, small sessions]].",
  ],
  [
    "Deep work, small sessions",
    "product",
    ["craft", "focus"],
    "# One session, one outcome\n\nChoose an action you can finish in twenty-five minutes. Close everything that does not help.\n\nAt the end, write one sentence about what changed.\n\n## Today\nConnect two notes and turn the connection into a prototype idea.\n\nRelated to [[Creative coding rituals]] and [[The one-person product lab]].",
  ],
  [
    "Interfaces you can play",
    "creative",
    ["interaction", "experiments"],
    "# Exploration is a way of thinking\n\nLet someone move, combine, and rearrange the material. A useful interaction can also be enjoyable.\n\n## Build next\nAn idea mixer that turns two existing notes into an experiment brief. Keep the original notes linked.\n\nBring together [[Graph thinking]], [[Build things that feel alive]] and [[The one-person product lab]].",
  ],
];
export function initialNotes(): Note[] {
  return seeds.map(([title, collection, tags, body], i) => ({
    id: `seed-${i}`,
    title,
    collection,
    tags,
    body,
    updated: Date.now() - i * 60000,
  }));
}
export function linkedTitles(body: string): string[] {
  return [...body.matchAll(/\[\[([^\]\n]+)\]\]/g)].map((match) =>
    match[1].trim(),
  );
}
export function validateNotes(value: unknown): value is Note[] {
  if (!Array.isArray(value) || value.length > 2000) return false;
  const ids = new Set<string>();
  const titles = new Set<string>();
  return value.every((note) => {
    if (
      !note ||
      typeof note.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,80}$/.test(note.id) ||
      ids.has(note.id) ||
      typeof note.title !== "string" ||
      !note.title.trim() ||
      note.title.length > 160 ||
      titles.has(note.title.toLowerCase()) ||
      typeof note.body !== "string" ||
      note.body.length > 200000 ||
      !Object.hasOwn(collections, note.collection) ||
      !Array.isArray(note.tags) ||
      !note.tags.every((tag: unknown) => typeof tag === "string") ||
      !Number.isFinite(note.updated)
    )
      return false;
    ids.add(note.id);
    titles.add(note.title.toLowerCase());
    return true;
  });
}
