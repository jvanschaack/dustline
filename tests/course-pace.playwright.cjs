const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:/Creek run/}).click();
    await page.evaluate(()=>{
      window.pair=(from,to)=>{
        me.p.copy(drill.ring.position);
        now=from;scoreTrigger(150);now=to;scoreTrigger(150);
      };
      window.labels=()=>{
        const texts=[],fn=label;
        try{label=s=>texts.push(String(s));drillHud(480,270)}
        finally{label=fn}
        return texts.join(' ')
      };
      // Waiting at the start line costs nothing. A miss starts the clock.
      now=11;scoreTrigger(0);pair(11.4,12);
      if(!labels().includes('ROAD   1.00s')||labels().includes('AHEAD'))throw Error('first pace');
      pair(14,15);pair(17,18);pair(20,21);
    });
    const board=page.locator('#board');
    assert.doesNotMatch(await board.innerText(),/VS LAST/i);
    assert.deepEqual(await page.evaluate(()=>drill.splits.map(s=>s.clear)),[100,400,700,1000]);
    await page.keyboard.press('t');
    await page.evaluate(()=>{
      pair(2,2.6);
      if(!labels().includes('0.40s AHEAD'))throw Error('not ahead');
      me.p.copy(drill.ring.position);
      if(labels().includes('AHEAD'))throw Error('obscured plate');
      pair(5,6.414);
      if(!labels().includes('0.41s BEHIND'))throw Error('not behind');
      pair(8,9);
      if(!labels().includes('EVEN'))throw Error('not even');
      pair(10,11.75)
    });
    const rows=await board.locator('tbody tr').evaluateAll(rows=>rows.map(r=>[r.cells[1].innerText,r.cells[2].innerText]));
    assert.deepEqual(rows,[['0.60s','−0.40s'],['4.41s','+0.41s'],['7.00s','Even'],['9.75s','−0.25s']]);
    assert.match(await board.innerText(),/Road to Truck took 0.81s longer/i);
    for(const [width,height] of [[320,300],[390,844],[480,360],[541,420],[640,360],[768,560],[960,540],[1280,720]]){
      await page.setViewportSize({width,height});
      const size=await board.evaluate(b=>[b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight,
        [...b.querySelectorAll('td,th,button')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.textContent)]);
      assert.deepEqual(size,[0,0,[]],'layout '+width+' '+JSON.stringify(size))
    }
    await page.keyboard.press('t');
    await page.evaluate(()=>{pair(4,5);now=ends;tick()});
    assert.match(await board.innerText(),/No shots/i);
    await page.keyboard.press('t');
    await page.evaluate(()=>{
      pair(1,2);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}));
      for(let i=0;i<48;i++){dt=1/60;tick()}
    });
    assert.deepEqual(await page.evaluate(()=>[drill.pace,drill.shots,opt.runBest]),[[60,441,700,975],0,1400]);
    await page.evaluate(()=>{quit();start('run')});
    assert.equal(await page.evaluate(()=>drill.pace),null);
    assert.deepEqual(errors,[]);
    console.log('Course times, first miss, labels, leg tip, layout, timeout, early retry and lobby reset passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
