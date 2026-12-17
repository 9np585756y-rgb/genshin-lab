const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.PARTY_TEST_URL || "http://127.0.0.1:8765/party.html";
(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    for (const width of [320, 768, 1280]) {
      const page=await browser.newPage({viewport:{width,height:900},isMobile:width===320,hasTouch:width<1000});
      const errors=[];
      page.on("pageerror", e=>errors.push(e.message));
      page.on("response", r=>{if(r.status()>=400&&new URL(r.url()).origin===new URL(base).origin)console.error("HTTP",r.status(),r.url());});
      page.on("requestfailed", r=>{if(new URL(r.url()).origin===new URL(base).origin)console.error("Request failed",r.url(),r.failure());});
      // All data required for the app are local. Image hosts can be unavailable.
      await page.route("**/*", route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
      await page.goto(base+"?v=0.26&character=10000060&tab=rotation");
      const add=page.locator('[data-rot="add"][data-action="E"]');
      try {await add.waitFor({timeout:20000});} catch(e) {
        console.error("Startup diagnostics",await page.title(),(await page.locator("body").innerText()).slice(0,1800),errors);
        throw e;
      }
      const slots=await page.locator("#slots > *").evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width};}));
      assert.equal(slots.length,4);
      assert(slots.every(s=>Math.abs(s.y-slots[0].y)<2&&s.w>0&&s.x+s.w<=width+1),JSON.stringify(slots));
      await page.locator('[data-con="0"]').selectOption("1");
      await add.click();
      await page.locator('[data-field="span"]').fill("3");
      await page.locator('[data-field="release"]').fill("1");
      await add.click(); // clicking immediately after numerical edit
      await page.locator(".rt-list button").nth(1).waitFor();
      assert.match(await page.locator(".rt-times").innerText(),/1→0\/2/);
      assert.match(await page.locator(".rt-times").innerText(),/11秒・21秒/);
      await page.locator('[data-rot="event-add"]').click();
      await page.locator('[data-field="event-0-count"]').fill("2");
      await page.locator(".rt-list button").first().click();
      await page.locator('[data-rot="event-add"]').click();
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/参考DPS/);
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/2\/2 ／ 3/);
      await page.locator("#save").click();
      await page.locator("#name").fill("browser-rotation-"+width);
      await page.locator("#nameForm").getByRole("button",{name:"決定"}).click();
      await page.waitForFunction(()=>!!localStorage.getItem("genshin-lab/parties/v1"));
      await page.reload();
      await page.locator('[data-tab="library"]').click();
      await page.locator('[data-use="0"]').click();
      await page.locator(".rt-list button").nth(1).waitFor();
      await page.locator(".rt-list button").first().click();
      assert.equal(await page.locator('[data-field="span"]').inputValue(),"3");
      assert.equal(await page.locator('[data-field="release"]').inputValue(),"1");
      assert.equal(await page.locator('[data-field="event-0-count"]').inputValue(),"1");
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/2\/2 ／ 3/);
      await page.goto(base+"?v=0.26&team=team-027&tab=rotation");
      await page.locator('[data-rot="comparison-build"]').click();
      assert.equal(await page.locator('#slots button[data-build]').filter({hasText:"Lv.90"}).count(),4);
      await page.locator('[data-rot="sample"]').click();
      await page.locator(".rt-list button").nth(7).waitFor();
      assert.equal(await page.locator(".rt-list button").count(),8);
      await page.locator('[data-field="autoHits"]').check();
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/自動候補/);
      assert.match(await page.locator(".rt-dmg-editor").innerText(),/候補/);
      await page.goto(base+"?v=0.26&team=team-027&tab=rotation");
      await page.locator('[data-rot="comparison-build"]').click();
      await page.locator('[data-rot="national"]').click();
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/8\/8 ／ 51/);
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/設置時保持/);
      await page.locator(".rt-list button").nth(5).click();
      await page.locator('[data-field="snapshotOffset"]').fill("0.5");
      assert.match(await page.locator(".rt-snapshot-note").innerText(),/ベネット 有効/);
      await page.locator('[data-field="snapshotDynamic"]').check();
      assert.match(await page.locator(".rt-snapshot-note").innerText(),/命中時更新/);
      await page.locator('[data-field="autoReactions"]').check();
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/元素反応の内訳/);
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/ICD/);
      await page.locator('[data-field="initialAura"]').selectOption("水");
      await page.locator(".rt-reactions summary").filter({hasText:"命中順"}).click();
      assert.equal(await page.locator(".rt-aura-log > div").count(),51);
      assert.match(await page.locator(".rt-reactions").innerText(),/独立反応/);
      assert.match(await page.locator(".rt-reactions").innerText(),/草原核/);
      await page.locator(".rt-reactions summary").filter({hasText:"独立反応ダメージログ"}).click();
      assert((await page.locator(".rt-transform-log > div").count())>0);
      await page.locator('[data-field="autoReactions"]').uncheck();
      assert.equal(await page.locator(".rt-reactions").count(),0);
      assert.match(await page.locator(".rt-dmg-summary").innerText(),/自動候補/);
      assert.deepEqual(errors,[]);
      console.log("PASS Chromium",width,"px, four slots, rotation edit, save/reload, archive");
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
