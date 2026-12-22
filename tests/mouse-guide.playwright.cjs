const {chromium}=require('playwright-core');
const {join}=require('node:path');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:480}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      window.denials=0;
      document.addEventListener('pointerlockerror',()=>window.denials++);
    });
    // A real browser refusal without changing the game's capture implementation.
    await page.route('http://localhost/**',route=>route.fulfill({
      path:join(__dirname,'..','Dustline.html'),contentType:'text/html',
      headers:{'Content-Security-Policy':'sandbox allow-scripts allow-same-origin'}
    }));
    await page.goto('http://localhost/guide');
    await page.focus('#range');
    await page.keyboard.press('Enter');
    const denied=n=>page.waitForFunction(n=>denials===n&&captureStatus==='Mouse lock unavailable',n,{polling:20});
    await denied(1);
    const guide=()=>page.evaluate(()=>{
      const text=ctx.fillText,rect=ctx.fillRect,labels=[],hot=[];
      try{
        ctx.fillRect=function(x,y,w,h){
          if(this.fillStyle===gold&&y>hud.height-34)hot.push([x,x+w]);
          rect.apply(this,arguments);
        };
        ctx.fillText=function(s,x,y,limit){
          if(y>hud.height-34){
            const half=Math.min(limit,this.measureText(s).width)/2;
            if(x-half<0||x+half>hud.width||labels.some(b=>b.end>x-half))throw Error('clipped or overlapping '+s);
            labels.push({s,end:x+half,active:hot.some(([l,r])=>x>l&&x<r)});
          }
          text.apply(this,arguments);
        };
        hudDraw();
      }finally{ctx.fillText=text;ctx.fillRect=rect}
      return {text:labels.map(b=>b.s).join(' '),active:labels.find(b=>b.active)?.s,pitch:me.pitch};
    });
    for(const [width,height] of [[320,480],[480,360],[1280,720],[640,480]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>hud.width===w,width,{polling:20});
      const row=await guide();
      assert.match(row.text,/lock unavailable.*Home.*Hold X.*P to retry/i);
      if(width>=640)assert.match(row.text,/Mouse lock unavailable.*Sides to turn/);
      assert.equal(row.active,undefined);
    }
    for(const sign of [1,-1]){
      const near=sign>0?1:478,far=479-near;
      await page.mouse.move(320,240);
      for(let i=0;i<3;i++){
        await page.mouse.move(320,near);
        const pitch=(await guide()).pitch;
        await page.keyboard.down('x');
        await page.mouse.move(320,far);
        const moving=await guide();
        assert.equal(moving.pitch,pitch);
        assert.match(moving.active,/X held/);
        if(i===1)await page.evaluate(()=>freeLook());
        await page.keyboard.up('x');
        // No animation frame between keydown and keyup on two of the strokes.
        // The first free event re-anchors in both cases, even at a new height.
        await page.mouse.move(320,far-sign*5);
        assert.equal((await guide()).pitch,pitch,'X release re-anchors without a turn');
      }
      const steep=await guide();
      assert.ok(steep.pitch*sign>1.45);
      assert.match(steep.active,/Home/);
      await page.keyboard.press('Home');
      const level=await guide();
      assert.equal(level.pitch,0);
      assert.equal(level.active,undefined);
    }
    await page.keyboard.press('p');
    await denied(2);
    await page.evaluate(()=>{world.requestPointerLock=undefined});
    const row=await guide();
    assert.match(row.text,/Mouse lock unavailable.*Home.*Hold X/);
    assert.doesNotMatch(row.text,/retry/);
    assert.deepEqual(errors,[]);
    console.log('Mouse lock denial, compact guidance, both pitch limits, X, Home and retry passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
