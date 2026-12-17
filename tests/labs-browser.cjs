// Run with Playwright from an HTTP server. Each browser context uses fresh storage.
const assert = require("node:assert/strict");
const pw = require("playwright");
const base = process.env.LABS_URL || "http://127.0.0.1:8765/";
async function main() {
  const engine = pw[process.env.LABS_BROWSER || "chromium"];
  const browser = await engine.launch({
    executablePath: process.env.LABS_BINARY,
  });
  try {
    for (const width of [375, 820, 1280]) {
      const p = await browser.newPage({
        viewport: { width, height: 860 },
        isMobile: width < 1000,
        hasTouch: width < 1000,
      });
      try {
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        p.setDefaultTimeout(12000);
        await p.route("**/*", (r) =>
          r.request().url().startsWith(base) ? r.continue() : r.abort(),
        );
        const check = async (path, ready) => {
          await p.goto(base + path, { waitUntil: "domcontentloaded" });
          await p.waitForSelector(ready);
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            path,
          );
        };
        const click = (s) => p.locator(s).first().click();
        await check("wish.html", "#settings");
        await click("#settings");
        for (const k of ["se", "bgm", "voice"])
          assert(!(await p.isChecked("#" + k)));
        await click("#calm");
        await p.locator("#calm").setChecked(true);
        await click("[data-close]");
        await click('[data-draw="10"]');
        await p.waitForSelector("#reveal h2");
        assert(await p.isHidden("#sky"));
        await click("#skip");
        assert.equal(await p.locator("#results button").count(), 10);
        await check(
          "collection.html#virtual",
          "[data-mode=virtual][aria-pressed=true]",
        );
        await click("[data-mode=real]");
        await click("#add");
        await p.selectOption("#object", "10000002");
        await p.fill("#level", "90");
        await click("#save");
        await click("#stock [data-pick]");
        await click("#send");
        await p.waitForSelector("#slots [data-build]");
        assert.match(await p.innerText("#slots"), /神里綾華/);
        await check("relation.html?id=10000002", "#scene button");
        assert.match(await p.innerText("#edges"), /神里綾人/);
        await check("world.html?character=10000002", "#needs button");
        await click('#needs button:has-text("緋櫻毬")');
        assert.match(await p.innerText("#info"), /鳴神島/);
        await check("media.html", ".vcard");
        assert.equal(await p.locator("iframe").count(), 0);
        assert.deepEqual(errors, []);
        console.log("PASS LABS", engine.name(), width);
      } finally {
        await p.context().close();
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
