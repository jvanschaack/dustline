const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1080,height:608}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await p.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await p.evaluate(()=>{
      Object.assign(opt,{mode:2,hc:false,allies:1,enemies:1});
      start();now=31;dt=1/60;paused=false;$('menu').hidden=true;
      relay.warned=true;me.p.set(1,0,15);me.yaw=me.pitch=0;
      units[2].kit.p=0;uav[0]=now+12;
      window.readMap=()=>{
        const text=[],dots=[],decks=[],rings=[],print=ctx.fillText,arc=ctx.arc,box=ctx.fillRect;
        try{
          ctx.fillText=function(s,x,y,...args){
            if(![x,y].every(Number.isFinite))throw Error('invalid map text');
            text.push(s);return print.call(this,s,x,y,...args)
          };
          ctx.arc=function(x,y,r,...args){
            if(r===1.3)dots.push([x,y]);
            if(x===0&&y===0)rings.push(r*Math.hypot(ctx.getTransform().a,ctx.getTransform().b));
            return arc.call(this,x,y,r,...args)
          };
          ctx.fillRect=function(x,y,w,h){
            if(y===-10&&w===7.2&&h===20)decks.push(x+w/2);
            return box.call(this,x,y,w,h)
          };
          hudDraw();return {text,dots,decks,rings}
        }finally{ctx.fillText=print;ctx.arc=arc;ctx.fillRect=box}
      }
    });
    const open=()=>p.keyboard.down('m'),close=()=>p.keyboard.up('m');
    const status=()=>p.evaluate(()=>fieldMapOpen());
    await p.mouse.move(340,100);await p.mouse.move(1078,100);
    const pose=()=>p.evaluate(()=>[me.yaw,me.pitch]);
    const before=await pose();
    await open();
    const first=await p.evaluate(()=>readMap());
    assert.deepEqual(first.decks,[0,-39]);
    assert.equal(first.dots.length,2);
    assert.ok(first.text.includes('BRIDGE')&&first.text.includes('NEXT   MILL YARD'));
    assert.deepEqual(await p.evaluate(()=>{
      uav[0]=0;units[2].loud={at:now,p:V(-8,0,4),until:now+1};
      return readMap().dots.at(-1)
    }),[-8,4]);
    await p.mouse.move(2,590);await p.mouse.wheel(0,120);
    await p.keyboard.down('w');
    assert.ok(await p.evaluate(()=>{
      const pos=me.p.clone(),time=now;
      renderer.info.autoReset=false;
      window.drawCalls=(ms=0)=>{
        renderer.info.reset();loop(last+ms);return renderer.info.render.calls
      };
      for(let i=0;i<8;i++)if(drawCalls(17)!==0)return false;
      return fieldMapOpen()&&windTime.value===now&&now>time&&pos.distanceTo(me.p)>.05&&me.weapon===me.kit.w
    }));
    await p.keyboard.up('w');await close();
    assert.ok(await p.evaluate(()=>drawCalls()>0));
    await p.mouse.move(540,304);assert.deepEqual(await pose(),before);
    await open();await p.mouse.click(100,100);
    assert.ok(await p.evaluate(()=>!fieldMapOpen()&&!tap&&!mouse[0]&&!targetingActive()));
    await close();await open();await p.keyboard.down('Tab');assert.equal(await status(),false);
    await p.keyboard.up('Tab');await close();await open();
    await p.evaluate(()=>{me.safe=0;damage(me,units[2],1,'Rift')});
    assert.equal(await status(),false);await close();
    await open();
    assert.ok(await p.evaluate(()=>{
      me.blind=now+1;
      return drawCalls()>0&&!fieldMapOpen()
    }));
    await close();await p.evaluate(()=>{me.blind=0});await open();
    assert.ok(await p.evaluate(()=>{
      if(drawCalls()!==0)return false;
      launch(units[2],0,V(),now+1);
      const frag=grenades.at(-1);
      frag.p.copy(eye(me));
      return drawCalls()>0&&!fieldMapOpen()&&frag.warned
    }));
    await close();
    await p.keyboard.down('g');await open();assert.equal(await status(),false);
    await close();await p.keyboard.up('g');
    await p.evaluate(()=>{
      Object.assign(opt,{mode:1,hc:true});start();uav[0]=55;
      units[2].kit.p=0;units[2].loud={p:units[2].p.clone(),at:now,until:now+2};
    });
    await open();
    for(const [width,height] of [[1280,720],[640,360],[800,450],[390,600],[320,300]]){
      await p.setViewportSize({width,height});
      const {text,dots}=await p.evaluate(()=>{resize();return readMap()});
      assert.deepEqual(dots,[]);
      assert.ok(text.includes('DEFEND')&&text.includes('ATTACK')&&text.includes('RELEASE M'))
    }
    const planted=await p.evaluate(()=>{
      phase='live';emp.team=1;emp.planted=true;emp.end=now+14;
      emp.p.copy(sites[0]);me.p.copy(emp.p);return readMap()
    });
    assert.ok(planted.text.some(s=>String(s).includes('DEFUSE')));
    assert.equal(planted.rings.filter(r=>r>planted.rings.at(-1)+1).length,2);
    assert.ok(await p.evaluate(()=>{
      opt.mode=2;start();me.p.copy(relay.p);keys.KeyM=true;
      const rings=readMap().rings;
      return rings[0]>rings.at(-1)+1
    }));
    await close();await p.evaluate(()=>{me.awards=[2];activate(me,2)});
    await open();assert.equal(await status(),false);await close();
    await p.evaluate(()=>{targeting=-1;start(true)});
    await p.keyboard.press('m');
    assert.ok(await p.evaluate(()=>drill.moving&&!fieldMapOpen()));
    assert.deepEqual(errors,[]);
    console.log('Field map crossings, live movement, cursor, attack, damage, scoreboard, Hardcore, strike and drill checks passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
