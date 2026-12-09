"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const root = path.join(__dirname, "..");
const skill = path.join(root, ".agents/skills/prospect-draft");
const { render } = require(path.join(skill, "runtime/core.cjs"));
const { loadConfig, loadTemplates } = require(path.join(skill, "runtime/data.cjs"));
const asset = path.resolve(process.env.PROSPECTDRAFT_STATIC || path.join(root, "prototype/index.html"));
const capture = process.argv.includes("--screenshots");
const origin = "https://prospect-draft.test";
const expected = render(loadConfig(), loadTemplates(), require("../examples/b01.json"));

async function clipboard(page) {
  return page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const html = item.types.includes("text/html") ? await (await item.getType("text/html")).text() : null;
    const plain = await (await item.getType("text/plain")).text();
    const root = new DOMParser().parseFromString(html ?? "", "text/html");
    return { html, plain, urls: [...root.querySelectorAll("a")].map(a => a.getAttribute("href")) };
  });
}

async function examples(page) {
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of ["a", "b"]) {
      await page.locator("#demo-" + name).click();
      await page.locator("#preview h1").waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await page.locator("#preview table").first().evaluate(node => node.scrollWidth <= node.parentElement.clientWidth), true);
      assert.match(await page.locator("#subject").innerText(), /^\[TEST\]/);
      assert.equal(await page.locator("#preview a[href]").count(), 0);
      if (name === "b") {
        assert.equal(await page.locator("#preview img").evaluate(img => img.complete && img.naturalWidth > 0), true);
        await page.locator("#preview img").evaluate(img => { img.style.display = "none"; });
        assert.match(await page.locator("#preview").innerText(), /Indoor parts shelving/);
        assert.match(await page.locator("#preview").innerText(), /Submit your requirements/);
        await page.locator("#preview img").evaluate(img => { img.style.display = ""; });
      }
      if (capture && ((name === "a" && width === 1280) || (name === "b" && width === 390))) {
        await page.locator(".message").screenshot({ path: path.join(root, "docs/images/" + (name === "a" ? "a01" : "b01") + ".png"), animations: "disabled" });
      }
    }
  }
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  assert.equal(await page.evaluate(() => sessionStorage.length), 0);
}

async function main() {
  const executablePath = process.env.CHROME_PATH || undefined;
  const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
  const errors = [];
  const unexpectedRequests = [];
  try {
    const secure = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await secure.route("**/*", async route => {
      if (route.request().url() === origin + "/") {
        await route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fs.readFileSync(asset) });
      } else {
        unexpectedRequests.push(route.request().url());
        await route.abort();
      }
    });
    await secure.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    const page = await secure.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin + "/");
    assert.equal(await page.evaluate(() => isSecureContext), true);
    await examples(page);
    await page.locator("#demo-b").click();
    await page.locator('[data-copy="html"]').click();
    await page.getByText("Copied to clipboard.").waitFor();
    const rich = await clipboard(page);
    assert.match(rich.html, /<table/);
    assert.deepEqual(rich.urls, [expected.ctaLinks.website, expected.ctaLinks.requirements]);
    assert.equal(rich.plain.replace(/\r\n/g, "\n"), expected.plain);
    await page.locator('[data-copy="plain"]').click();
    await page.waitForFunction(async (text) => (await navigator.clipboard.readText()).replace(/\r\n/g, "\n") === text, expected.plain);
    const plain = await clipboard(page);
    assert.equal(plain.html, null);
    await page.locator('[data-copy="subject"]').click();
    await page.waitForFunction(async (subject) => await navigator.clipboard.readText() === subject, expected.subject);
    await page.locator('[name="recipientVerified"]').uncheck();
    assert.equal(await page.locator('[data-copy="html"]').isDisabled(), true);
    await page.getByRole("button", { name: "Render draft" }).click();
    assert.match(await page.locator("#status").innerText(), /requires confirmation/);
    const custom = loadConfig();
    custom.profile.mode = "live";
    custom.profile.company = "Sample Studio";
    custom.profile.trusted.image = [{ origin: "https://example.com", pathPrefix: "/images" }];
    custom.catalog.products.forEach(p => { if (p.b01?.media?.kind === "demo") delete p.b01.media; });
    custom.catalog.products[0].b01.media = { kind: "https", url: "https://example.com/images/dividers.png", alt: "Product image unavailable offline" };
    await page.getByText("Company configuration", { exact: true }).click();
    await page.locator("#config-file").setInputFiles({ name: "demo-company.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(custom)) });
    await page.getByText("Configuration loaded.").waitFor();
    assert.equal(await page.locator("#profile").innerText(), "Sample Studio");
    await page.locator('[name="template"]').selectOption("B01");
    await page.locator('[name="company"]').fill("Sample Buyer");
    await page.locator('[name="recipient"]').fill("buyer@example.com");
    await page.locator('[name="recipientVerified"]').check();
    await page.locator('[name="fit"]').check();
    await page.locator('[name="sourceNote"]').fill("Fictional interview and matching application.");
    await page.locator('[name="reason"]').fill("Your parts shelves are reset between orders.");
    await page.getByRole("button", { name: "Render draft" }).click();
    assert.match(await page.locator("#preview").innerText(), /Product image unavailable offline/);
    assert.equal(await page.locator("#preview img").count(), 0);
    await page.locator("#config-text").fill("{invalid");
    await page.getByRole("button", { name: "Apply configuration" }).click();
    assert.match(await page.locator("#status").innerText(), /valid JSON/);
    await page.reload();
    assert.equal(await page.locator("#profile").innerText(), "Fictional demo data");
    await secure.close();

    const local = await browser.newContext();
    await local.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: {
        write: () => Promise.reject(new Error("Unavailable in simulated clipboard policy")),
        writeText: () => Promise.reject(new Error("Unavailable in simulated clipboard policy"))
      } });
    });
    const file = await local.newPage();
    file.on("pageerror", error => errors.push(error.message));
    file.on("request", request => {
      if (/^https?:/.test(request.url())) unexpectedRequests.push(request.url());
    });
    await file.goto(pathToFileURL(asset).href);
    await file.locator("#demo-b").click();
    await file.locator('[data-copy="html"]').click();
    await file.getByText("Use your system Copy shortcut on the selection.").waitFor();
    const fallback = await file.evaluate(() => {
      const data = new DataTransfer();
      const event = new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true });
      document.getElementById("preview").dispatchEvent(event);
      return { cancelled: event.defaultPrevented, html: data.getData("text/html"), plain: data.getData("text/plain") };
    });
    assert.deepEqual(fallback, { cancelled: true, html: expected.html, plain: expected.plain });
    await file.locator('[data-copy="plain"]').click();
    await file.locator("#manual").waitFor();
    assert.equal(await file.locator("#manual").inputValue(), expected.plain);
    assert.equal(await file.locator("#manual").evaluate(el => el.selectionEnd === el.value.length), true);
    assert.deepEqual(unexpectedRequests, []);
    assert.deepEqual(errors, []);
    console.log("Browser checks passed (" + browser.version() + "): both templates at 1280/390/320, hidden images, HTTPS clipboard readback, local fallback, offline import and validation.");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
