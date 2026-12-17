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
        await check("relation.html?id=npc-alice","#scene .orbit");
        assert.equal(await p.locator("#center").inputValue(),"npc-alice");
        assert(await p.locator(".edge-label").count()>0);
        await p.locator(".edge-label").filter({hasText:"母娘"}).click();
        assert.match(await p.locator("#edge-focus").innerText(),/クレー/);
        await p.locator("#labels").uncheck();
        assert.equal(await p.locator(".edge-label").count(),0);
        await p.locator("#labels").check();
        await p.selectOption("#org-group","ファデュイ");
        assert((await p.locator("#org option").count())<10);
        await p.selectOption("#kind","npc");
        await p.fill("#org-find","ファデュイ");
        assert(await p.locator("#center option").count()>0);
        await p.goto(base+"relation.html?id=npc-surtalogi");
        await p.waitForSelector(".center-node .human-fallback");
        assert(await p.locator(".center-node .human-fallback").isVisible());
        await p.locator("#spoiler").check();
        assert.match(await p.locator("#edges").innerText(),/スカーク/);
        await check("npcs.html?id=npc-alice",".npc-profile");
        await p.locator('.npc-profile a[href="relation.html?id=npc-alice"]').first().click();
        await p.waitForSelector(".center-node");
        assert.equal(await p.locator("#center").inputValue(),"npc-alice");
        await check("world.html?character=10000002", "#needs button");
        await click('#needs button:has-text("緋櫻毬")');
        assert.match(await p.innerText("#info"), /鳴神島/);
        await check("media.html", ".vcard");
        assert.equal(await p.locator("iframe").count(), 0);
        await p.route("https://cdn.wikiwiki.jp/**",r=>r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="280"/>'}));
        await check("events.html?version=7.3",".event-body");
        assert.equal(await p.locator(".version-pv").getAttribute("href"),"media.html?version=7.3");
        assert.equal(await p.locator(".no-banner").count(),0);
        assert(await p.locator(".event-card .event-banner img").count()>0);
        assert(await p.locator(".event-line").count()>0);
        await p.selectOption("#images","no");
        assert.equal(await p.locator(".event-card").count(),0);
        assert(await p.locator(".event-line").count()>0);
        await p.selectOption("#images","");
        await click(".version-pv");
        await p.waitForSelector(".vcard");
        assert.equal(await p.locator("#mv").inputValue(),"7.3");
        await click(".film-event-link");
        await p.waitForSelector(".event-body");
        assert.equal(await p.locator("#version").inputValue(),"7.3");
        await p.unroute("https://cdn.wikiwiki.jp/**");
        await check("events.html?version=7.3",".event-body");
        await p.locator(".event-banner img").evaluateAll(imgs=>imgs.forEach(img=>img.loading="eager"));
        await p.waitForFunction(()=>document.querySelectorAll(".event-card").length===0);
        assert.equal(await p.locator(".no-banner").count(),0);
        assert.equal(await p.locator(".event-line").count(),13);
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
