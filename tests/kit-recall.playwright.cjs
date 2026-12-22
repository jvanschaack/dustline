const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{allies:2,enemies:2,mode:1,hc:true,slot:5,volume:0,captions:true});
      Object.assign(opt.kits[5],{w:0,a:2,l:1,t:1,p:1,q:1,r:1});
      Object.assign(opt.kits[6],{w:0,a:3,l:0,t:0,p:2,q:0,r:0});
      Object.assign(opt.kits[7],{w:3,a:0,l:1,t:0,p:2,q:0,r:1});
      Object.assign(opt.kits[8],{...opt.kits[7],a:3});
      window.setupKit=mode=>{
        opt.mode=mode;opt.hc=mode===1;opt.slot=5;
        start();paused=false;resetKeys();$('menu').hidden=true;
        if(mode===1)return;
        units[1].name='Hawkeye';units[3].name='Rooster';
        now=5;me.safe=0;damage(me,units[3],200,'Lodestar',true);
        now+=.3;pov();fps=120;
        me.movementCue={text:'Glass',at:now,side:1};
        me.shotCue={text:'Gunfire',at:now,side:-1}
      };
      window.drawKit=()=>{
        const old=ctx.fillText,rows=[];
        ctx.fillText=function(text,x,y,max){
          const m=ctx.measureText(text),width=Math.min(max,m.width);
          const left=x-width*(ctx.textAlign==='center'?.5:ctx.textAlign==='right'?1:0);
          rows.push({text:String(text),left,right:left+width,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent});
          old.call(ctx,text,x,y,max)
        };
        try{hudDraw()}finally{ctx.fillText=old}
        for(const a of rows){
          if(a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight)
            throw Error('Off-screen at '+innerWidth+'px: '+a.text);
          for(const b of rows.slice(0,rows.indexOf(a))){
            if(b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top)
              throw Error('Overlap at '+innerWidth+'px: '+a.text+' / '+b.text)
          }
        }
        return rows.map(a=>a.text).join('|')
      }
    });
    const press=()=>page.keyboard.press('BracketRight'),read=()=>page.evaluate(()=>drawKit());
    for(const mode of [1,0,2,3]){
      await page.evaluate(mode=>setupKit(mode),mode);
      assert.match(await read(),/CUSTOM 01.*RIFT 30.*Suppressor.*Sticky.*Smoke.*Ghost.*Focus.*Technician/);
      await press();
      assert.match(await read(),/CUSTOM 02.*RIFT 30.*Extended mag.*2× Frag.*Flashbang.*Supply.*Quick hands.*Soft step/);
      assert.equal(await page.evaluate(()=>me.kit.a),mode===1?3:2);
      await press();
      assert.match(await read(),/LODESTAR.*Built-in 4×/);
      await press();
      if(mode>1)continue;
      for(const [width,height] of [[320,300],[360,360],[559,360],[560,360],[599,360],[600,360],[640,480],[800,450],[960,540],[1920,1080]]){
        await page.setViewportSize({width,height});
        await page.evaluate(()=>resize());
        const shown=await read();
        assert.match(shown,/CUSTOM 04.*LODESTAR.*Extended mag.*2× Sticky.*Flashbang.*Supply.*Quick hands.*Technician/);
        assert.match(shown,mode===1?/CHANGE CLASS.*ESC/:/NEXT CLASS/);
        assert.doesNotMatch(shown,/Glass|Gunfire/);
        if(mode===0)assert.match(shown,/Rooster\|[^|]*Lodestar[^|]*\|YOU/)
      }
    }
    // In a short replay the upcoming Relay site can cover the tag above the body.
    await page.setViewportSize({width:320,height:300});
    await page.evaluate(()=>{
      Object.assign(opt,{mode:2,diff:2,slot:8});resize();start();now=4;dt=1/60;
      const enemy=units[3];me.p.set(0,0,6);me.hp=1;me.safe=0;
      Object.assign(enemy,{target:me,weapon:3,ammo:{3:10},ready:0,yaw:pi,pitch:-.1});
      enemy.p.set(0,0,3);enemy.kit.a=2;historyFrames.push(recordFrame());
      now+=.1;fire(enemy);now+=.1;relay.warned=true;loop(last);
      if(!killcamActive())throw Error('No replay')
    });
    const replay=await read();
    assert.match(replay,/KILLCAM.*SKIP.*NEXT CLASS.*NEXT   \/   /);
    assert.equal(replay.split('|').filter(s=>s==='YOU').length,2,'body and elimination feed');
    assert.deepEqual(errors,[]);
    console.log('Cyber setup, respawn previews, same-primary swaps and elimination feed passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
