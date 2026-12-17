const { test, expect } = require("@playwright/test");

test("the muted intro plays once automatically and both logos replay it", async ({ page }) => {
  const clips = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".mp4")) clips.push(request.url());
  });
  await page.goto("/");
  const intro = page.getByRole("dialog", { name: "Welcome to Chennai Mobile X-Ray" });
  await expect(intro).toBeVisible();
  const video = intro.locator("video");
  await expect(video).toHaveJSProperty("muted", true);
  await expect.poll(() => video.evaluate((player) => player.currentTime)).toBeGreaterThan(0.12);
  await expect(intro).toBeHidden({ timeout: 5000 });
  await expect(page.getByRole("heading", { name: "Digital X-rays. Right at home." })).toBeVisible();
  expect(clips.some((clip) => clip.endsWith("/home-intro.mp4"))).toBe(true);

  const initialCount = clips.length;
  await page.reload();
  await expect(page.locator("[data-home-intro]")).not.toHaveAttribute("open", "");
  expect(clips).toHaveLength(initialCount);

  await page.locator(".site-header .brand").click();
  await expect(intro).toBeVisible();
  await expect(page).toHaveURL("/");
  await intro.getByRole("button", { name: "Skip intro" }).click();
  await expect(intro).toBeHidden();
  await expect(page.getByRole("main")).toBeFocused();

  await page.goto("/services");
  await page.locator(".brand--footer").click();
  await expect(intro).toBeVisible();
  await expect(page).toHaveURL("/");
  await intro.getByRole("button", { name: "Skip intro" }).click();
  await page.reload();
  await expect(intro).toBeHidden();
});

test("phone playback fits in a compact card and Escape reaches the homepage", async ({ page }) => {
  const intro = page.getByRole("dialog", { name: "Welcome to Chennai Mobile X-Ray" });
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/?intro=1");
    await expect(intro).toBeVisible();
    const video = intro.locator("video");
    await expect(video).toHaveAttribute("src", /^\/static\/video\/home-intro-mobile\.mp4(?:\?|$)/);
    await expect(video).toHaveJSProperty("videoWidth", 1080);
    await expect(video).toHaveJSProperty("videoHeight", 810);
    const card = await intro.boundingBox();
    expect(card.width).toBeLessThanOrEqual(viewport.width * 0.85);
    expect(card.height).toBeLessThanOrEqual(viewport.height * 0.47);
    const skip = intro.getByRole("button", { name: "Skip intro" });
    await expect(skip).toBeInViewport();
    await expect(skip).toBeFocused();
    await expect(skip.locator("use")).toHaveAttribute("href", /#arrow-right$/);
    await page.keyboard.press("Escape");
    await expect(intro).toBeHidden();
    await expect(page.locator(".hero-copy").getByRole("link", { name: "Book a home X-ray" })).toBeVisible();
  }
});

test("reduced motion and section links bypass the intro and its downloads", async ({ page }) => {
  const clips = [];
  page.on("request", (request) => {
    if (request.url().includes("/static/video/")) clips.push(request.url());
  });
  const intro = page.locator("[data-home-intro]");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/services");
  await page.locator(".site-header .brand").click();
  await expect(page).toHaveURL("/");
  await expect(intro).not.toHaveAttribute("open", "");

  await page.goto("/services");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#book");
  await expect(intro).not.toHaveAttribute("open", "");
  await expect(page.locator("[data-booking]")).toBeInViewport();
  expect(clips).toEqual([]);
});

test("a missing or slow video releases the homepage", async ({ page }) => {
  await page.route("**/static/video/*.mp4", (route) => route.abort());
  await page.goto("/");
  const intro = page.locator("[data-home-intro]");
  await expect(intro).not.toHaveAttribute("open", "");

  await page.unroute("**/static/video/*.mp4");
  await page.route("**/static/video/*.mp4", () => {});
  await page.goto("/?intro=1", { waitUntil: "domcontentloaded" });
  await expect(intro).toHaveAttribute("open", "");
  await expect(intro).not.toHaveAttribute("open", "", { timeout: 2300 });
  await expect(page.locator(".hero-copy").getByRole("link", { name: "Book a home X-ray" })).toBeVisible();
});
