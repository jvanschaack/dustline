const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{mode:0,slot:3,allies:4,enemies:1,reduceMotion:1});
      start();phase='live';paused=false;now=12;dt=1/60;resetKeys();
      $('menu').hidden=true;
      window.tags=(positions,pitch,zoom,z=14)=>{
        me.p.set(0,0,z);me.yaw=0;me.pitch=pitch;ads=zoom;
        for(let i=1;i<units.length;i++)units[i].p.set(...(positions[i-1]||[-42,0,-53]));
        pov();camera.updateMatrixWorld();
        const shown=[],print=ctx.fillText,cx=hud.width/2,cy=hud.height/2;
        try{
          ctx.fillText=function(text,x,y,...args){
            const a=units.find(u=>u.name===text);
            if(a){
              const half=this.measureText(text).width/2+5;
              if(a.team||x<half||x>hud.width-half||y<10||y>hud.height-10)throw Error('invalid tag '+text);
              if(Math.abs(x-cx)<half+16&&Math.abs(y-cy)<30)throw Error('blocked sight '+text);
              if(scopeVisible()&&Math.hypot(Math.abs(x-cx)+half,Math.abs(y-cy)+10)>scopeRadius(hud.height)-4)
                throw Error('scope surround '+text);
              if(shown.some(t=>Math.abs(t.x-x)<t.half+half&&Math.abs(t.y-y)<18))throw Error('stacked tags');
              shown.push({id:a.id,x,y,half})
            }
            print.call(this,text,x,y,...args)
          };
          hudDraw();return shown.map(t=>t.id).sort()
        }finally{ctx.fillText=print}
      }
    });
    for(const [width,height] of [[1080,608],[640,360]]){
      await page.setViewportSize({width,height});
      for(const hc of [true,false]){
        const tags=await page.evaluate(hc=>{
          resize();opt.hc=hc;
          const crowd=[[-.07,0,4],[.16,0,-1],[3,0,3],[.32,0,-14],[.65,0,-7]];
          return [
            window.tags(crowd,.032,1),window.tags(crowd,.032,0),
            window.tags([[0,0,-5],[-1.8,0,-1],[3,0,3],[.32,0,-14],[0,0,4]],0,1),
            window.tags([[0,0,12.7]],-.18,1),
            window.tags([[-.37,0,0],[.37,0,0]],.032,0)
          ]
        },hc);
        assert.deepEqual(tags,[[1],[1,3],[2],[1],[1,2]],width+'px Hardcore='+hc)
      }
    }
    assert.deepEqual(await page.evaluate(()=>{
      opt.hc=true;
      const positions=[[0,0,-5]];
      const clear=window.tags(positions,0,1);
      me.tactical=1;launch(me,3,V(),now);
      const g=grenades.at(-1);g.stuck=true;g.p.set(0,.08,7);
      equipment();now+=1.1;equipment();
      const behind=window.tags(positions,0,1);
      smoke[0].p.copy(eye(me));
      const inside=window.tags([[0,0,12.7]],-.18,1);
      now+=C.smoke;equipment();
      // The vehicle north of the bridge blocks an otherwise centered teammate.
      const wall=window.tags([[0,0,-36]],0,1,-20);
      if(smoke.length||visible(eye(me),eye(units[1])))throw Error('invalid solid cover');
      return [clear,behind,inside,wall]
    }),[[1],[],[],[]]);
    assert.deepEqual(errors,[]);
    console.log('Squad names, hostile occlusion, close scope, clear sights, smoke and walls passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
