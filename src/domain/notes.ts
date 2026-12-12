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
