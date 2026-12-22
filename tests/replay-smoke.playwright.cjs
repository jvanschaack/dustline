const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:800,height:450},offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)};
      function setup(late){
        Object.assign(opt,{mode:0,hc:false,slot:0,allies:1,enemies:1,diff:2,volume:0});
        start();phase='live';now=5;paused=false;dt=1/60;$('menu').hidden=true;
        const [,ally,enemy]=units;
        me.p.set(0,0,-2);me.hp=1;me.yaw=pi;ally.p.set(-6,0,-13);
        Object.assign(enemy,{target:me,weapon:0,ready:0,yaw:0,pitch:-.048});
        enemy.p.set(0,0,10);enemy.kit.a=2;enemy.ammo[0]=30;
        function cloud(x,z){
          ally.tactical=1;launch(ally,3,V(),now);
          let g=grenades.at(-1);g.stuck=true;g.p.set(x,.08,z);
          equipment();return smoke.at(-1)
        }
        const end=cloud(1.1,3.8).end;
        for(let i=0;i<54;i++){
          now=end-2.47+i*.05;equipment();
          if(!i)check(!visible(eye(enemy),eye(me)),'missing initial cover');
          if(late&&i===30)cloud(9,2);
          historyFrames.push(recordFrame())
        }
        now=end+.2;equipment();
        check(visible(eye(enemy),eye(me)),'shot blocked');
        fire(enemy);
        check(killcamActive()&&replay.clouds.length===(late?2:1),'replay membership');
        return cloud
      }
      let tags=0,draws=0,liveDraws=0;
      const draw=label;
      label=(s,...args)=>{if(s==='YOU'&&args[2]===14&&args[3]===blue)tags++;draw(s,...args)};
      const at=t=>{
        now=me.dead+t;equipment();tags=draws=0;
        for(let f of replay.clouds)f.o.onAfterRender=()=>draws++;
        loop(last);
        check(replay.clouds.every(f=>!f.o.parent),'historical mesh left attached');
        return replay.clouds[0].r
      };
      const deploy=setup(false);
      const live=deploy(0,4);
      live.o.onAfterRender=()=>liveDraws++;
      // Simulate the no-fragment-depth fallback without changing the actual GPU.
      function insideOverlay(){
        const m=screeningCloud.material,side=m.side;
        m.side=T.FrontSide;
        try{
          hudDraw();
          return ctx.getImageData(10,190,1,1).data.join()==='105,112,112,255'
        }finally{m.side=side}
      }
      check(at(.7)===4.8&&!tags&&draws===1,'expired cover missing from replay '+[tags,draws,replay.clouds[0].r,replay.screened]);
      camera.position.copy(replay.clouds[0].p);
      check(insideOverlay(),'missing fallback inside historical smoke');
      check(live.o.visible&&live.r<4.8&&live.o.parent===dynamic,'changed current smoke');
      check(Math.abs(at(1.97)-2.4)<.001&&!tags&&draws===1,'wrong dispersion time');
      check(at(2.71)===0&&tags===1&&!draws&&replayTrace.visible,'shot or tag missing');
      camera.position.copy(live.p);
      check(!insideOverlay()&&!liveDraws,'live smoke rendered during playback');
      check(live.r===4.8&&!visible(eye(units[2]),eye(me)),'live screen disappeared');
      const time=screeningCloud.material.uniforms.time.value;
      check(time===me.dead&&windTime.value===now,'smoke clock affected live wind');
      replay.duration=0;
      units[1].p.set(0,0,10);units[1].yaw=units[1].pitch=0;
      loop(last);
      check(liveDraws===1,'live smoke missing after playback');
      setup(true);
      at(.3);check(draws===1,'future screen visible');
      at(1.6);check(draws===2&&Math.abs(replay.clouds[1].r-.48)<.001,'late screen growth '+[draws,...replay.clouds.map(f=>f.r)]);
      check(smoke[0].o!==replay.clouds[1].o&&smoke[0].o.material===replay.clouds[1].o.material,
        'replay should only share the material and geometry')
    });
    await page.keyboard.press('Space');
    assert.ok(await page.evaluate(()=>{
      loop(last);
      if(killcamActive()||screeningCloud.material.uniforms.time.value!==now||!smoke[0].o.visible)return false;
      newRound();
      return !historyFrames.length&&!smoke.length&&!replay
    }));
    assert.deepEqual(errors,[]);
    console.log('Killcam smoke timing, hidden labels, live cloud isolation, skip and reset passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
