import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

const storageKey = "constellation.v1";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("creates a note, escapes HTML, and keeps it after reload", async ({
  page,
}) => {
  await page.locator('[data-action="new"]').first().click();
  await page.getByLabel("Title", { exact: true }).fill("An experiment");
  await page
    .locator("#note-body")
    .fill(
      "# A thought\n\n[[Graph thinking]]\n\n<script>window.injected = true</script>",
    );
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator(".inspector h2")).toHaveText("An experiment");
  expect(await page.evaluate(() => Object.hasOwn(window, "injected"))).toBe(
    false,
  );
  await page.reload();
  await page.getByLabel("Search notes").fill("An experiment");
  await page
    .locator("#search-results")
    .getByRole("button", { name: "An experiment ↗", exact: true })
    .click();
  await expect(page.locator(".inspector h2")).toHaveText("An experiment");
});

test("renaming updates incoming links and rejects duplicate titles", async ({
  page,
}) => {
  await page.locator("#graph-note").selectOption("seed-4");
  await page.locator('[data-action="edit"]').first().click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Graph thinking revised");
  await page.getByRole("button", { name: "Save note" }).click();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(
    saved.find((note: { id: string }) => note.id === "seed-3").body,
  ).toContain("[[Graph thinking revised]]");
  await page.locator('[data-action="new"]').first().click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Graph thinking revised");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator("#form-error")).toContainText("already exists");
});

test("imports Markdown and applies a complete batch only after validation", async ({
  page,
}) => {
  await page.locator("#import-file").setInputFiles({
    name: "An imported thought.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("Linked to [[Graph thinking]]."),
  });
  await expect(page.locator("#toast")).toContainText("1 notes added");
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.locator("#import-file").setInputFiles([
    {
      name: "A staged note.md",
      mimeType: "text/markdown",
      buffer: Buffer.from("A thought"),
    },
    {
      name: "Invalid.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"notes":[{}]}'),
    },
  ]);
  await expect(page.locator("#toast")).toContainText("not a valid");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("exports a backup that can be imported into an empty atlas", async ({
  page,
}) => {
  const downloadEvent = page.waitForEvent("download");
  await page.locator('.sidebar [data-action="export"]').click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("constellation-atlas.json");
  const backupPath = await download.path();
  expect(backupPath).toBeTruthy();
  await page.evaluate((key) => localStorage.setItem(key, "[]"), storageKey);
  await page.reload();
  await page
    .locator("#import-file")
    .setInputFiles({
      name: download.suggestedFilename(),
      mimeType: "application/json",
      buffer: await readFile(backupPath!),
    });
  await expect(page.locator("#toast")).toContainText("13 notes added");
  await expect(page.locator("#graph-note option")).toHaveCount(14);
});

test("Spark lab saves a brief linked to both source notes", async ({
  page,
}) => {
  await page.locator('[data-view="spark"]').click();
  await page.locator('[data-action="mix"]').click();
  await page.locator("#keep-spark").click();
  await expect(page.locator(".inspector h2")).toContainText("×");
  await expect(page.locator(".note-body")).toContainText("assembled locally");
  await expect(page.locator(".connections .connected-note")).toHaveCount(2);
});

test("focus sessions pause, persist, and link captured thoughts", async ({
  page,
}) => {
  await page.clock.install();
  await page.locator('[data-view="focus"]').click();
  await page.locator('[data-action="timer"]').click();
  await page.clock.fastForward(6000);
  await page.locator('[data-action="timer"]').click();
  await expect(page.locator("#timer")).toHaveText("24:54");
  await page.reload();
  await page.locator('[data-view="focus"]').click();
  await expect(page.locator("#timer")).toHaveText("24:54");
  await page.locator('[data-action="capture"]').click();
  await expect(page.locator("#note-body")).toHaveValue(
    /\[\[Build things that feel alive\]\]/,
  );
});

test("all views fit mobile and expose backup controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const view of ["atlas", "notes", "spark", "focus"]) {
    await page.locator(`[data-view="${view}"]`).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
  }
  await expect(
    page.locator('.mobile-data-actions [data-action="export"]'),
  ).toBeVisible();
});

test("an empty atlas accepts its first note", async ({ page }) => {
  await page.evaluate((key) => localStorage.setItem(key, "[]"), storageKey);
  await page.reload();
  await page.locator('[data-action="new"]').first().click();
  await page.getByLabel("Title", { exact: true }).fill("A fresh start");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator(".inspector h2")).toHaveText("A fresh start");
});
