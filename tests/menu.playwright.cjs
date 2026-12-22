const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const key = k => page.keyboard.press(k);
    const active = () => page.evaluate(() => document.activeElement.textContent);
    const visible = async selector => {
      const box = await page.locator(selector).boundingBox();
      const {width,height} = page.viewportSize();
      assert.ok(box && box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=height,
        selector + ' outside ' + width + 'x' + height);
    };
    for (const [width,height] of [[1366,768],[1280,720],[1024,640],[854,480],[640,480]]) {
      await page.setViewportSize({width,height});
      for (const tab of ['Settings','Create-a-Class','Play']) {
        await page.getByRole('button',{name:tab,exact:true}).click();
        await visible('#main .primary');
        assert.ok(await page.evaluate(() => {
          const main = document.querySelector('main');
          return main.scrollHeight<=main.clientHeight && main.scrollWidth<=main.clientWidth;
        }), tab + ' overflow at ' + width);
      }
      // Move from Play across the other two navigation buttons to the first mode arrow.
      for (let i=0; i<3; i++) await key('Tab');
      assert.match(await page.evaluate(() => document.activeElement.ariaLabel), /Previous game mode/);
      await key('Enter');
      assert.match(await page.evaluate(() => document.activeElement.ariaLabel), /Relay/);
      await visible('#main .primary');
      await key('Enter');
      assert.match(await page.evaluate(() => document.activeElement.ariaLabel), /Cyber Attack/);
      await key('Enter');
      assert.match(await page.evaluate(() => document.activeElement.ariaLabel), /Team Deathmatch/);
      await key('h');
      await visible('#overlay .primary');
      assert.equal(await active(),'Back');
      await page.locator('#overlay h2').click();
      await key('Tab');
      assert.equal(await active(),'Back');
      await key('Escape');
      assert.match(await page.evaluate(() => document.activeElement.ariaLabel), /Previous game mode/);
    }
    await page.getByRole('button',{name:'Hardcore'}).focus();
    await key('Space');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')), 'true');
    await page.getByRole('button',{name:'Deploy'}).focus();
    await key('Enter');
    assert.equal(await active(),'Start match');
    await key('Enter');
    await page.waitForFunction(() => playing && !paused && frame>0);
    assert.deepEqual(errors, []);
    console.log('Keyboard deploy, dialog focus, mode, toggle and five layout sizes passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
