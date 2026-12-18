const assert = require("node:assert/strict"),
  { chromium } = require("playwright");
const base = process.env.LABS_URL || "http://127.0.0.1:8765/";
(async () => {
  const b = await chromium.launch();
  try {
    for (const width of [320, 375, 1280]) {
      const p = await b.newPage({ viewport: { width, height: 850 } }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.route("https://**/*", (r) =>
        r.request().url().startsWith(base) ? r.continue() : r.abort(),
      );
      await p.goto(base + "archive.html");
      await p.locator("#archive-list a").first().waitFor();
      assert.equal(await p.locator("#archive-list a").count(), 128);
      if (width <= 375)
        assert.equal(
          await p
            .locator("#archive-list")
            .evaluate(
              (x) => getComputedStyle(x).gridTemplateColumns.split(" ").length,
            ),
          4,
        );
      const fits = async () =>
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          p.url(),
        );
      await fits();
      assert.match(await p.innerText("header"), /Ver\.57/);
      await p.selectOption("#archive-content", "model");
      assert.equal(await p.locator(".model-badge").count(), 13);
      assert.equal(await p.locator(".archive-card").count(), 13);
      await p.selectOption("#archive-content", "birthdays");
      assert.equal(await p.locator(".archive-card").count(), 111);
      await p.click("#archive-reset");
      await p.selectOption("#archive-region", "スネージナヤ");
      await p.fill("#archive-query", "戸松遥");
      assert.equal(await p.locator(".archive-card").count(), 1);
      await p.locator(".archive-card").click();
      await p.waitForSelector(".archive-splash");
      assert.equal(await p.innerText("#archive-detail h1"), "アナスターシャ");
      await p.locator("#archive-back").click();
      await p.waitForSelector(".archive-card");
      assert.equal(await p.inputValue("#archive-query"), "戸松遥");
      await p.click("#archive-reset");
      await p.selectOption("#archive-rarity", "4");
      await p.selectOption("#archive-element", "炎");
      assert((await p.locator(".archive-card").count()) > 1);
      await p.locator(".archive-card").first().click();
      await p.waitForSelector("#wishes .banner-tile [data-art]");
      await p.goBack();
      await p.waitForSelector(".archive-card");
      assert.equal(await p.inputValue("#archive-element"), "炎");
      await p.click("#archive-reset");
      await p.selectOption("#archive-select", "10000005");
      assert.match(await p.innerText("#outfits"), /新たなる天地/);
      assert.equal(await p.locator("#model-launch").count(), 0);
      assert.match(
        await p.getAttribute("#models a", "href"),
        /traveler-aether$/,
      );
      await p.selectOption("#archive-select", "10000089");
      await p.locator("#archive-detail h1").waitFor();
      assert.equal(
        await p.locator("#archive-detail h1").innerText(),
        "フリーナ",
      );
      assert((await p.locator("#archive-detail .art-tile").count()) > 5);
      assert.match(await p.locator("#archive-detail").innerText(), /祈願/);
      assert((await p.locator(".archive-splash").boundingBox()).height >= 330);
      assert.equal(await p.locator(".archive-splash img").count(), 1);
      assert.match(
        await p.locator(".archive-splash").getAttribute("data-art"),
        /UI_Gacha_AvatarImg_Furina/,
      );
      await fits();
      assert.equal(await p.locator("iframe").count(), 0);
      await p.click('[href="#models"]');
      await p.click("#model-launch");
      assert.match(
        await p.getAttribute("#model-view iframe", "src"),
        /^https:\/\/sketchfab\.com\/models\/[a-f0-9]{32}\/embed/,
      );
      await fits();
      await p.click("#model-close");
      await p.locator("#model-view iframe").waitFor({ state: "detached" });
      await p.click('[href="#birthdays"]');
      assert.equal(await p.inputValue("#birth-year"), "2026");
      await p.selectOption("#birth-year", "2025");
      assert.equal(await p.locator("#birthday-art button").count(), 2);
      await p.locator("#birthday-art button").first().click();
      assert.match(
        await p.getAttribute("#art-source", "href"),
        /hoyolab\.com\/article\/41722038$/,
      );
      await p.click("#art-next");
      assert.match(await p.getAttribute("#art-source", "href"), /41722039$/);
      await p.click("#art-close");
      await p.selectOption("#birth-year", "");
      assert.equal(await p.locator("#birthday-art button").count(), 5);
      await p.click(".archive-splash");
      assert(await p.locator("#art-source").isHidden());
      await p.waitForSelector("#art-dialog[open]");
      const caption = await p.innerText("#art-caption");
      await p.click("#art-zoom");
      assert.equal(await p.locator("#art-view.zoomed").count(), 1);
      await p.click("#art-next");
      assert.notEqual(await p.innerText("#art-caption"), caption);
      await p.keyboard.press("ArrowLeft");
      assert.equal(await p.innerText("#art-caption"), caption);
      await p.keyboard.press("Escape");
      assert.equal(await p.locator("#art-dialog[open]").count(), 0);
      await p.goto(
        base + "org-chart.html?region=" + encodeURIComponent("モンド"),
      );
      await p.locator(".org-member").first().waitFor();
      assert((await p.locator(".org-group").count()) > 1);
      assert.match(
        await p.locator('[data-node="10000003"]').innerText(),
        /代理団長/,
      );
      await p.locator('[data-node="10000003"]').click();
      assert.match(await p.locator("#chart-edges").innerText(), /実の姉妹/);
      assert.equal(
        await p.locator(".org-member[aria-pressed=true]").count(),
        1,
      );
      await fits();
      await p.locator(".org-edge summary").first().click();
      assert(await p.locator(".org-edge details[open] a").count());
      await p.uncheck("#chart-labels");
      assert(await p.locator(".org-lines span").first().isHidden());
      await p.check("#chart-labels");
      await p.fill("#chart-query", "フリーナ");
      await p.click('[data-node="10000089"]');
      assert(!/神格と人性/.test(await p.innerText("#chart-edges")));
      await p.check("#chart-spoiler");
      assert.match(await p.innerText("#chart-edges"), /神格と人性/);
      await p.uncheck("#chart-spoiler");
      await p.fill("#chart-query", "アンバー");
      await p.click('[data-node="10000021"]');
      assert.match(await p.innerText("#chart-edges"), /コレイ/);
      assert.equal(await p.locator(".mentioned").count(), 0);
      await p.check("#chart-mentions");
      assert.equal(await p.locator(".mentioned").count(), 0);
      assert(await p.isVisible("#mention-note"));
      await p.check("#chart-spoiler");
      assert((await p.locator(".mentioned").count()) > 0);
      await p.selectOption("#chart-type", "友人");
      assert.match(await p.innerText("#chart-edges"), /エウルア/);
      assert.equal(await p.locator(".mentioned").count(), 0);
      await p.selectOption("#chart-mode", "affiliation");
      await p.selectOption("#chart-scope", "往生堂");
      assert.equal(await p.locator(".org-member").count(), 2);
      await p.selectOption("#chart-mode", "org");
      assert((await p.locator(".org-member").count()) > 0);
      await p.goto(base + "voice-index.html");
      await p.locator(".voice-source-card").first().waitFor();
      assert.equal(await p.locator(".voice-source-card").count(), 128);
      await p.selectOption("#voice-index-character", "10000089");
      assert.equal(await p.locator(".voice-source-card").count(), 1);
      assert.deepEqual(errors, []);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 2,
        ),
      );
      await p.close();
      console.log("PASS archive browser", width);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
