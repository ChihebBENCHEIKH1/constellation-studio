import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { preview } from "vite";

const directory = new URL("../docs/screenshots/", import.meta.url);
await mkdir(directory, { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4198, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    deviceScaleFactor: 1,
  });
  await page.goto("http://127.0.0.1:4198");
  await page.evaluate(() => document.fonts.ready);
  await page
    .getByRole("button", { name: "Pause constellation animation" })
    .click();
  await page.screenshot({
    path: new URL("atlas.png", directory).pathname,
    fullPage: true,
  });
  for (const view of ["notes", "spark", "focus"]) {
    await page.locator(`[data-view="${view}"]`).click();
    if (view === "spark") await page.locator('[data-action="mix"]').click();
    await page.screenshot({
      path: new URL(`${view}.png`, directory).pathname,
      fullPage: true,
    });
  }
  await page.locator('[data-view="atlas"]').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: new URL("mobile.png", directory).pathname,
    fullPage: true,
  });
  console.log("Captured atlas, notes, Spark lab, focus, and mobile views.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
