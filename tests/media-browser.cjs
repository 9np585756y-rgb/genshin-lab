// Film room regression. External video playback is not asserted: the iframe is mocked.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.LABS_URL || "http://127.0.0.1:8765/";
(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    for (const width of [375,820,1280]) {
      const p = await browser.newPage({viewport:{width,height:860},isMobile:width===375,hasTouch:width<1000});
      try {
        const errors = [];
        let videoRequests = 0;
        p.on("pageerror", e=>errors.push(e.message));
        await p.route("**/*", r=>{
          const url=r.request().url();
          if (url.startsWith("https://www.youtube-nocookie.com/embed/")) {
            videoRequests++;
            return r.fulfill({status:200,contentType:"text/html",body:"<html><body>test player</body></html>"});
          }
          return url.startsWith(base) ? r.continue() : r.abort();
        });
        await p.goto(base+"media.html?character=10000026");
        await p.locator("#media .vcard").first().waitFor();
        assert.equal(await p.locator("#mc").inputValue(),"10000026");
        assert.match(await p.locator("#film-status").innerText(),/トレーラー・エピソード 2本/);
        assert.equal(await p.locator("#media iframe").count(),0);
        assert.equal(videoRequests,0);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await p.locator('#film-tabs [data-genre="エピソード"]').click();
        assert.equal(await p.locator("#media .vcard").count(),1);
        assert.match(await p.locator("#media .vcard").innerText(),/護法仙衆夜叉録/);
        await p.locator('[data-video="qgIVrMfs-r4"]').click();
        await p.locator("#player iframe").waitFor();
        assert.match(await p.locator("#player iframe").getAttribute("src"),/qgIVrMfs-r4/);
        await p.locator("#player iframe").evaluate(el=>new Promise(resolve=>{
          if(el.contentWindow) resolve(); else el.addEventListener("load",resolve,{once:true});
        }));
        await p.locator("#end-video").click();
        assert.equal(await p.locator("#player iframe").count(),0);
        await p.locator('#film-tabs [data-genre="キャラトレーラー"]').click();
        assert.equal(await p.locator('[data-video="qgIVrMfs-r4"]').count(),0);
        await p.selectOption("#mc","10000003");
        assert.match(await p.locator("#film-status").innerText(),/未確認/);
        await p.locator('#film-tabs [data-genre="エピソード"]').click();
        assert.equal(await p.locator("#media .vcard").count(),0);
        await p.locator('#film-status [data-genre=""]').click();
        assert(await p.locator("#media .vcard").count()>0);
        await p.locator("#mreset").click();
        await p.fill("#mq","ジン");
        assert.match(await p.locator("#film-status").innerText(),/未確認/);
        await p.locator("#mreset").click();
        assert.equal(await p.locator("#media .vcard").count(),18);
        await p.locator("#film-more").click();
        assert.equal(await p.locator("#media .vcard").count(),36);
        const lower=p.locator(".vcard [data-video]").nth(30);
        await lower.scrollIntoViewIfNeeded();
        const y=await p.evaluate(()=>scrollY);
        assert(y>100);
        await lower.click();
        await p.locator("dialog#player[open] iframe").waitFor();
        assert(Math.abs((await p.evaluate(()=>scrollY))-y)<5);
        await p.locator("#end-video").click();
        assert.equal(await p.locator("#player iframe").count(),0);
        assert(Math.abs((await p.evaluate(()=>scrollY))-y)<5);
        assert.equal(await p.locator(".vcard").count(),36);
        await p.locator('#film-tabs [data-genre="キャラトレーラー"]').click();
        await p.selectOption("#ms","5.x");
        assert(await p.locator(".vcard").count()>0);
        assert((await p.locator(".vcard .film-top small").allTextContents()).filter(t=>t.includes("実装 Ver.")).every(t=>t.includes("実装 Ver.5.")));
        await p.locator("#mreset").click();
        await p.selectOption("#mr","4");
        await p.locator('#film-tabs [data-genre="キャラトレーラー"]').click();
        assert(await p.locator(".vcard").count()>0);
        assert((await p.locator(".vcard .film-top small").allTextContents()).filter(t=>t.includes("★")).every(t=>t.includes("★4")));
        await p.selectOption("#mr","5");
        assert((await p.locator(".vcard .film-top small").allTextContents()).filter(t=>t.includes("★")).every(t=>t.includes("★5")));
        await p.locator('#film-tabs [data-genre="公式PV"]').click();
        assert.equal(await p.locator("#mr").inputValue(),"");
        assert(await p.locator('[data-video="7FEl4aRKtOE"]').count());
        assert.equal(await p.locator("#mv option").count(),56);
        await p.selectOption("#ms","5.x");
        assert.equal(await p.locator("#mv option").count(),10);
        assert.equal(await p.locator(".vcard").count(),9);
        await p.selectOption("#ms","");
        await p.selectOption("#mv","5.0");
        assert.equal(await p.locator(".vcard").count(),1);
        await p.selectOption("#mv","");
        await p.selectOption("#mv","1.0");
        assert.equal(await p.locator(".vcard").count(),1);
        assert.equal(await p.locator('[data-video="wnUsoPAG5kY"]').count(),1);
        await p.selectOption("#mv","7.3");
        assert.equal(await p.locator('[data-video="BzOljOpUehA"]').count(),1);
        await p.goto(base+"media.html?version=6.3");
        await p.locator('[data-video="wTL5hRtmWjM"]').waitFor();
        assert.equal(await p.locator("#mv").inputValue(),"6.3");
        await p.selectOption("#mc","10000026");
        await p.locator('#film-status a').click();
        await p.locator("#media .vcard").first().waitFor();
        assert.match(p.url(),/character\.html\?id=10000026#media/);
        assert.match(await p.locator("#film-status").innerText(),/トレーラー・エピソード 2本/);
        assert.equal(await p.locator("#media iframe").count(),0);
        await p.locator('#media .film-line a').click();
        await p.locator("#media .vcard").first().waitFor();
        assert.match(p.url(),/media\.html\?character=10000026/);
        assert.equal(await p.locator("#mc").inputValue(),"10000026");
        assert.deepEqual(errors,[]);
        console.log("PASS media browser",width);
      } finally { await p.context().close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
