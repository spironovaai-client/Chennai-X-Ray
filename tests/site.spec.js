const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");
const { mkdirSync } = require("node:fs");

const pages = ["/", "/about", "/services", "/services/home-x-ray", "/services/portable-digital-x-ray", "/patient-care", "/service-areas", "/gallery", "/faq", "/contact", "/book-appointment", "/privacy-policy", "/terms", "/does-not-exist"];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (location.pathname === "/") sessionStorage.setItem("chennai-home-intro-seen", "1");
  });
});

async function loadImages(page) {
  return page.evaluate(async () => {
    const images = [...document.querySelectorAll("img[src]")];
    for (const image of images) image.loading = "eager";
    await Promise.allSettled(images.map(image => image.decode()));
    return images.filter(image => !image.complete || !image.naturalWidth).map(image => image.currentSrc || image.src);
  });
}

test("all routes render unique metadata and load assets without console errors", async ({ page }) => {
  const errors = [];
  const titles = new Set();
  const descriptions = new Set();
  const sprite = await page.request.get("/static/svg/icons.svg");
  expect(sprite.ok()).toBe(true);
  const symbolIds = new Set([...(await sprite.text()).matchAll(/<symbol id="([^"]+)"/g)].map((match) => match[1]));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", (response) => {
    if (response.status() >= 400 && !response.url().endsWith("/does-not-exist")) errors.push(response.url());
  });
  for (const path of pages) {
    const response = await page.goto(path);
    expect(response.status()).toBe(path === "/does-not-exist" ? 404 : 200);
    titles.add(await page.title());
    descriptions.add(await page.locator('meta[name="description"]').getAttribute("content"));
    await expect(page.locator("main h1")).toHaveCount(1);
    expect(await loadImages(page), path).toEqual([]);
    const icons = await page.locator("svg.icon use").evaluateAll((uses) =>
      uses.map((use) => use.getAttribute("href").split("#").at(-1)));
    expect(icons.filter((id) => !symbolIds.has(id)), path).toEqual([]);
  }
  expect(titles.size).toBe(pages.length);
  expect(descriptions.size).toBe(pages.length);
  expect(errors.filter((error) => !error.includes("404 (Not Found)"))).toEqual([]);
});

test("responsive homepage and booking layouts at all requested widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const previews = {390: "mobile", 768: "tablet", 1440: "desktop"};
  mkdirSync("screenshots", { recursive: true });
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 960 });
    for (const path of ["/", "/book-appointment"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (previews[width]) {
        expect(await loadImages(page), path).toEqual([]);
        await page.screenshot({ path: `screenshots/${path === "/" ? "home" : "booking"}-${previews[width]}.png`, animations: "disabled", fullPage: true });
      }
    }
  }
});

test("keyboard navigation, FAQ, gallery filter and lightbox", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("button", { name: "Open navigation" }).click();
  const navigation = page.getByRole("dialog");
  await expect(navigation).toBeVisible();
  await navigation.getByRole("link", { name: "FAQs", exact: true }).click();
  await expect(page).toHaveURL("/faq");
  const question = page.locator("summary").first();
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details").first()).toHaveAttribute("open", "");
  await expect(question.locator(".direction-icon")).toHaveCSS("rotate", "180deg");
  await page.goto("/gallery");
  const filter = page.getByRole("button", { name: "Patient care", exact: true });
  await filter.click();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".gallery-card:visible")).toHaveCount(2);
  const item = page.getByRole("link", { name: "Open image of Professional Patient Care" });
  await item.click();
  const lightbox = page.getByRole("dialog");
  await expect(lightbox).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(lightbox.locator("p")).toHaveText("Care During Recovery");
  const previous = lightbox.getByRole("button", { name: "Previous image" });
  await expect(previous.locator("use")).toHaveAttribute("href", /#arrow-left$/);
  await previous.click();
  await expect(lightbox.locator("p")).toHaveText("Professional Patient Care");
  await page.keyboard.press("Escape");
  await expect(lightbox).not.toBeVisible();
  await expect(item).toBeFocused();
});

test("desktop service dropdown and examination preselection", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Services", exact: true });
  await menu.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Digital X-Ray at Home", exact: true }).first().click();
  await expect(page).toHaveURL("/services/home-x-ray");
  await page.getByRole("link", { name: "Request This Service" }).click();
  await expect(page.getByLabel("Preferred Service")).toHaveValue("Digital X-Ray at Home");
  await page.goto("/");
  await page.getByRole("link", { name: "Chest Enquire now", exact: true }).click();
  await expect(page.getByLabel("X-Ray Type")).toHaveValue("Chest");
});

test("booking validates, encodes details, suppresses duplicate opens and stores nothing", async ({ page }) => {
  await page.addInitScript(() => {
    window.waRequests = [];
    window.open = (...args) => window.waRequests.push(args);
  });
  const requests = [];
  page.on("request", request => requests.push(request.url()));
  await page.goto("/book-appointment?type=Chest");
  const submit = page.getByRole("button", { name: "Send Appointment Request via WhatsApp" });
  await submit.click();
  await expect(page.getByLabel("Your Name")).toBeFocused();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await page.getByLabel("Your Name").fill("Booking Test & Family");
  await page.getByLabel("Mobile Number").fill("1234000000");
  await page.getByLabel("Preferred Service").selectOption("Digital X-Ray at Home");
  await page.getByLabel("Service Area").fill("Adyar");
  await page.getByLabel("Pincode", { exact: true }).fill("123");
  await page.getByLabel("Preferred Appointment Date").fill("2000-01-01");
  await submit.click();
  await expect(page.getByText("Enter a valid 10-digit Indian mobile number.")).toBeVisible();
  await expect(page.getByText("Enter a valid 6-digit Indian pincode.")).toBeVisible();
  await expect(page.getByText("Choose today or a future date in India.")).toBeVisible();
  await expect(page.getByText("Please agree before opening WhatsApp.")).toBeVisible();
  await page.getByLabel("Mobile Number").fill("+91 90000 00000");
  await page.getByLabel("Pincode", { exact: true }).fill("600020");
  await page.getByLabel("Preferred Appointment Date").fill("");
  await page.getByRole("checkbox").check();
  await submit.click();
  await page.locator("[data-booking]").evaluate((form) => form.requestSubmit());
  const calls = await page.evaluate(() => window.waRequests);
  expect(calls).toHaveLength(1);
  const recipient = new URL(calls[0][0]);
  expect(recipient.origin + recipient.pathname).toBe("https://wa.me/919080768526");
  expect(recipient.href).toContain("Booking%20Test%20%26%20Family");
  expect(recipient.searchParams.get("text")).toContain("X-Ray Type: Chest");
  expect(recipient.searchParams.get("text")).toContain("Pincode: 600020");
  expect(recipient.searchParams.get("text")).not.toMatch(/Preferred Date:|Preferred Time:|Additional Message:/);
  await expect(page.getByRole("status")).toContainText("Please send the message to our team.");
  await expect(page.getByRole("link", { name: "Open WhatsApp again" })).toHaveAttribute("href", calls[0][0]);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  expect(requests.some((url) => url.includes("Booking%20Test"))).toBe(false);
});

test("area enquiry pre-fills WhatsApp and telephone links are callable", async ({ page }) => {
  let message;
  await page.route("https://wa.me/**", async (route) => {
    message = new URL(route.request().url()).searchParams.get("text");
    await route.fulfill({ body: "WhatsApp intercepted for testing" });
  });
  await page.goto("/service-areas");
  expect(await page.locator('a[href="tel:+919080768526"]').count()).toBeGreaterThan(0);
  await page.getByLabel("Select your area").selectOption("OMR");
  await page.getByLabel("Pincode (optional)").fill("600096");
  await page.getByRole("button", { name: "Check Service Availability" }).click();
  expect(message).toContain("OMR (pincode 600096)");
});

test("reduced motion avoids smooth scrolling and missing photos have a fallback", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/static/images/hero/doorstep-visit-*", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".hero-photo")).toHaveClass(/is-missing/);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});

test("automated WCAG checks on key views", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/book-appointment", "/gallery", "/contact"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => node.target) })), path).toEqual([]);
  }
});

test("the earliest appointment date follows midnight in Kolkata", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-16T19:00:00Z"));
  await page.goto("/book-appointment");
  await expect(page.getByLabel("Preferred Appointment Date")).toHaveAttribute("min", "2026-12-17");
});

test("the booking page offers phone and WhatsApp when JavaScript is disabled", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:8000/book-appointment");
  await expect(page.getByRole("button", { name: "Send Appointment Request via WhatsApp" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "open WhatsApp directly" })).toHaveAttribute("href", /^https:\/\/wa\.me\/919080768526\?text=/);
  await context.close();
});

test("homepage navigation marks the current section and draws the appointment timeline", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const shortcuts = page.getByRole("navigation", { name: "On this page" });
  const process = shortcuts.getByRole("link", { name: "How it works" });
  await process.click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await expect(process).toHaveAttribute("aria-current", "location");

  const progress = page.locator(".home-steps__track span");
  await progress.scrollIntoViewIfNeeded();
  const hasScrollAnimation = await page.evaluate(() => window.ScrollTrigger.getAll()
    .some((trigger) => trigger.trigger?.matches("[data-home-progress]") && trigger.vars.scrub));
  expect(hasScrollAnimation).toBe(true);

  const questions = shortcuts.getByRole("link", { name: "FAQs" });
  await questions.click();
  await expect(questions).toHaveAttribute("aria-current", "location");
  await expect(process).not.toHaveAttribute("aria-current", "location");
});

test("mobile homepage booking keeps optional details out of the way until needed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    window.appointmentLinks = [];
    window.open = (url) => window.appointmentLinks.push(url);
  });
  await page.goto("/");
  await page.locator(".hero-copy").getByRole("link", { name: "Book a home X-ray" }).click();
  await expect(page).toHaveURL(/#book$/);
  const form = page.locator("[data-booking]");
  const optional = form.locator("details");
  await expect(form.getByLabel("Preferred Appointment Date")).not.toBeVisible();
  await form.getByLabel("Your Name").fill("Test Patient");
  await form.getByLabel("Mobile Number").fill("9000000000");
  await form.getByLabel("Preferred Service").selectOption("Digital X-Ray at Home");
  await form.getByLabel("Service Area").fill("Adyar");
  await form.getByRole("checkbox").check();
  await optional.locator("summary").click();
  await form.getByLabel("Pincode", { exact: true }).fill("123");
  await optional.locator("summary").click();

  const send = form.getByRole("button", { name: "Send Appointment Request via WhatsApp" });
  await send.click();
  await expect(optional).toHaveAttribute("open", "");
  await expect(form.getByLabel("Pincode", { exact: true })).toBeFocused();
  await form.getByLabel("Pincode", { exact: true }).fill("600020");
  await send.click();
  const [request] = await page.evaluate(() => window.appointmentLinks);
  expect(new URL(request).searchParams.get("text")).toContain("Pincode: 600020");
});

test("homepage coverage lets visitors choose their area before opening WhatsApp", async ({ page }) => {
  let message;
  await page.route("https://wa.me/**", async (route) => {
    message = new URL(route.request().url()).searchParams.get("text");
    await route.fulfill({ body: "WhatsApp intercepted for testing" });
  });
  await page.goto("/");
  await page.getByRole("link", { name: /Check your area/ }).click();
  await expect(page).toHaveURL(/#service-areas$/);

  const coverage = page.locator(".home-coverage-form");
  await coverage.getByRole("radio", { name: "OMR", exact: true }).check();
  await expect(coverage.getByRole("radio", { name: "OMR", exact: true })).toBeChecked();
  expect(message).toBeUndefined();
  await coverage.getByLabel("Pincode (optional)").fill("600096");
  await coverage.getByRole("button", { name: "Check on WhatsApp" }).click();
  expect(message).toContain("OMR (pincode 600096)");
});
