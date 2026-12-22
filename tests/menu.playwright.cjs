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
    const active = () => page.evaluate(() => document.activeElement===document.body?'body':document.activeElement.textContent);
    const visible = async selector => {
      const box = await page.locator(selector).boundingBox();
      const {width,height} = page.viewportSize();
      assert.ok(box && box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=height,
        selector + ' outside ' + width + 'x' + height);
    };
    const holdEnter = async () => {
      await page.keyboard.down('Enter');
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
    };
    // Use only the initial focus and native keyboard navigation. Holding
    // Enter must never confirm the briefing or redeploy after leaving.
    assert.equal(await active(),'Deploy');
    await holdEnter();
    assert.equal(await active(),'Start match');
    await key('Escape');
    assert.equal(await active(),'Deploy');
    await page.setViewportSize({width:640,height:480});
    for(const complete of [false,true]){
      await key('Tab');await key('Tab');
      assert.match(await active(),/Steel drill/);
      await visible('#range');await key('Enter');
      assert.ok(await page.evaluate(()=>drill&&!drill.run&&!paused));
      if(complete){
        await page.evaluate(()=>{scoreTrigger(0);now=ends;tick()});
        await key('Shift+Tab');await key('Shift+Tab');
        assert.equal(await active(),'Lobby');
      }else{
        await key('Escape');
        assert.equal(await active(),'Resume');
        await key('Tab');await key('Tab');
        assert.equal(await active(),'Leave drill');
      }
      await holdEnter();
      assert.equal(await active(),'Deploy');
      await visible('#main .primary');
    }
    const sizes = [[1366,768],[1280,720],[1024,640],[854,480],[640,480],[800,450],[854,360],[640,360]];
    for (const [width,height] of sizes) {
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
      assert.match(await page.evaluate(() => document.activeElement.ariaLabel), /Salvage/);
      assert.match(await page.locator('#main p').first().innerText(),/red radios/i);
      await visible('#main .primary');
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
      assert.ok(await page.evaluate(() => {
        const guide = document.querySelector('#overlay');
        return guide.scrollHeight<=guide.clientHeight && guide.scrollWidth<=guide.clientWidth;
      }), 'Controls overflow at ' + width + 'x' + height);
      await page.locator('#overlay .kicker').click();
      await key('Tab');
      assert.equal(await active(),'Back');
      await key('Escape');
      assert.match(await page.evaluate(() => document.activeElement.ariaLabel), /Previous game mode/);
    }
    // The compact armory folds its preview away without replacing the focused control.
    await page.getByRole('button',{name:'Create-a-Class'}).click();
    await page.getByLabel('Edit class').selectOption('5');
    const primary=page.getByRole('combobox',{name:'Primary'});
    await primary.selectOption('0');
    await page.getByLabel('Attachment').selectOption('0');
    await primary.selectOption('3');
    assert.equal(await page.getByLabel('Attachment').inputValue(),'1');
    assert.equal(await page.locator('.weaponSheet strong').textContent(),'Built-in 4×');
    await page.getByRole('button',{name:'Equip class'}).focus();
    for (const [width,height] of [[854,360],[480,320],[640,360]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(() => {
        const box=document.activeElement.getBoundingClientRect();
        return box.top>=document.querySelector('main').getBoundingClientRect().top &&
          box.bottom<=document.querySelector('footer').getBoundingClientRect().top;
      });
      assert.equal(await active(),'Equip class');
      assert.equal(await page.locator('#preview').isVisible(),width>=760);
    }
    await key('Enter');
    assert.equal(await active(),'Deploy');
    await page.getByRole('button',{name:'Hardcore'}).focus();
    await key('Space');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')), 'true');
    await page.getByRole('button',{name:'Deploy'}).focus();
    await key('Enter');
    assert.equal(await active(),'Start match');
    await key('Enter');
    await page.waitForFunction(() => playing && !paused && frame>0);
    // Hold jump across the transition. Its release must not press Resume.
    await page.keyboard.down('Space');
    await key('Escape');
    await page.keyboard.down('Space');await page.keyboard.up('Space');
    assert.equal(await active(),'Resume');
    await key('Tab');await key('Tab');
    assert.equal(await active(),'Leave match');
    await holdEnter();
    assert.equal(await active(),'Deploy');
    assert.ok(await page.evaluate(()=>!playing&&paused&&$('overlay').hidden));
    assert.deepEqual(errors, []);
    console.log('Keyboard deploy, dialog focus, mode, toggle and eight layout sizes and armory resize passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
