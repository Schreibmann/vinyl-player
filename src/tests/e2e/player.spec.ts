import { expect, test } from "playwright/test";

const fixture = "public/fixtures/tone.wav";

test("shows the empty state", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Vinyl Player" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("NO RECORD");
  await expect(page.getByText("Audio stays on this device")).toBeVisible();
});

test("loads a fixture and starts playback", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles(fixture);
  await expect(page.getByText("tone.wav")).toBeVisible();
  await expect(page.getByText("READY")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("PLAYING")).toBeVisible({ timeout: 8000 });
});

test("pause freezes progress and start resumes", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles(fixture);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("PLAYING")).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("NEEDLE LIFTED")).toBeVisible();
  const paused = await page.locator(".track-meta").innerText();
  await page.waitForTimeout(700);
  await expect(page.locator(".track-meta")).toHaveText(paused);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("PLAYING")).toBeVisible({ timeout: 8000 });
});

test("speed preset updates the displayed rate controls", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles(fixture);
  await page.getByRole("button", { name: "45" }).click();
  await expect(page.getByRole("button", { name: "45" })).toHaveClass(
    /chip-active/,
  );
});

test("replaces the loaded file", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles(fixture);
  await expect(page.getByText("tone.wav")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(fixture);
  await expect(page.getByRole("status")).toHaveText("READY");
  await expect(page.getByText("tone.wav")).toBeVisible();
});

test("mobile layout keeps transport and effect controls reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await page.getByRole("button", { name: "Effect controls" }).click();
  await expect(page.getByRole("button", { name: "3 Vintage" })).toBeVisible();
});

test("keyboard help lists shortcuts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Keyboard shortcuts" }).click();
  await expect(page.getByRole("heading", { name: "Keyboard" })).toBeVisible();
});
