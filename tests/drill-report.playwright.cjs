const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let seed=42;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{slot:0,volume:0,drillBest:4000,swingBest:2000});
      save();window.saved=localStorage.getItem('dustline2');
      window.shoot=(index,y=0,zoom=1)=>{
        now+=1;posePlates();
        const p=drill.plates[index].p;
        ads=zoom;kick=drift=sway=0;
        me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y+y-eye(me).y,dist(me.p,p));
        fire(me);
      };
      window.finishRun=()=>{now=ends;tick()};
      start(true);paused=false;$('menu').hidden=true;
      shoot(3);                       // Opening 23 m center
      setPlate(1);shoot(1,.38);       // 8 m edge hit
      setPlate(2);shoot(2,4,0);shoot(2,4,0);
      const print=label,labels=[];
      label=(text,...args)=>{labels.push(text);print(text,...args)};
      loop(last);label=print;
      if(!labels.includes('STEEL  /  33 m'))throw Error('Missing distance for the current plate');
      shoot(2);
      setPlate(1);shoot(4);           // Wrong plate counts against gold
      finishRun();
    });
    const rows=()=>page.locator('.splits tbody tr').evaluateAll(rows=>
      rows.map(r=>Array.from(r.cells,c=>c.textContent)));
    assert.deepEqual(await rows(),[
      ['8 m','1 / 2','0','1','50%'],['20–24 m','1 / 1','1','0','100%'],['33 m','1 / 3','1','2','33%']
    ]);
    const tip=()=>page.locator('.practiceTip').innerText();
    assert.match(await tip(),/2 hip-fire misses at 33 m/);
    assert.deepEqual(await page.locator('.report b').allTextContents(),['3 / 6','50%','2','4000']);
    const fits=()=>page.locator('#board').evaluate(b=>b.scrollWidth<=b.clientWidth&&b.scrollHeight<=b.clientHeight&&
      [...b.querySelectorAll('button,td,th')].every(el=>el.scrollWidth<=el.clientWidth));
    assert.ok(await fits(),'640x360 report overflow');
    await page.evaluate(()=>{
      opt.slot=4;
      start('swing');paused=false;setPlate(1);shoot(1);
      if(drill.hits!==1||drill.splits[0].shots!==1)throw Error('Counted shotgun pellets separately');
      setPlate(2);shoot(1);finishRun();
    });
    assert.match(await tip(),/1 shot hit an inactive plate/);
    const swing=await rows();
    assert.deepEqual(swing[1],['20–24 m','No shots']);
    assert.deepEqual(swing[2],['33 m','0 / 1','0','1','0%']);
    assert.ok(await fits(),'Swing report overflow');
    await page.evaluate(()=>{
      start('swing');paused=false;setPlate(2);scoreTrigger(0);
      drill.retryAt=now;tick();
      if(drill.unlit||drill.splits.some(s=>s.shots))throw Error('Partial run leaked into retry');
      scoreTrigger(100);finishRun();
      if(saved!==localStorage.getItem('dustline2'))throw Error('Saved transient stats');
    });
    assert.match(await tip(),/center at 20–24 m/);
    assert.deepEqual(await rows(),[['8 m','No shots'],['20–24 m','1 / 1','0','0','100%'],['33 m','No shots']]);
    assert.ok(await page.evaluate(()=>{
      start(true);paused=false;
      scoreTrigger(150,true); // An inactive shotgun pellet cannot override a gold hit.
      return !drill.unlit&&practiceTip().includes('Every shot hit center');
    }));
    assert.deepEqual(errors,[]);
    console.log('Drill distance, active plate, missed shots, shotgun, retry and compact results passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
