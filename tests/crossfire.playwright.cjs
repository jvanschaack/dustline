const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,name)=>{if(!ok)throw Error(name)};
      Object.assign(opt,{mode:0,hc:false,allies:0,enemies:2,volume:0});
      start();paused=false;now=7;me.p.set(0,0,20);me.yaw=0;
      const front=units[1],other=units[2];
      function hitFrom(a,bearing){
        a.p.copy(me.p).addScaledVector(dir(bearing),6);
        damage(me,a,1,'Rift 30')
      }
      function redAt(bearing,r=92){
        const t=bearing-me.yaw;
        const x=Math.round(hud.width/2+r*Math.sin(t)),y=Math.round(hud.height/2-r*Math.cos(t));
        const [rr,g,b,a]=ctx.getImageData(x,y,1,1).data;
        return rr>g+75&&g<130&&b<120&&a>100;
      }
      hitFrom(front,0);now+=.14;hitFrom(other,pi/2);
      front.p.set(-10,0,5);other.p.set(2,0,15);
      for(let yaw of [0,.9,-1.3,pi]){
        me.yaw=yaw;hudDraw();
        check(redAt(0)&&redAt(pi/2),'missing fixed direction '+yaw);
        check(redAt(pi/2,98)&&!redAt(0,98),'latest indicator '+yaw);
      }
      now+=1.4;me.yaw=0;hudDraw();
      check(!redAt(0)&&redAt(pi/2),'old direction outlived its cue');
      hitFrom(other,pi-.05);
      for(let i=0;i<12;i++)hitFrom(front,-pi+i/100);
      check(earlierHits.length===1,'overlapping angle or pellet duplicates');
      hitFrom(other,0);hitFrom(other,pi/2);hitFrom(other,-pi/2);
      check(earlierHits.length===2,'uncapped');
      me.safe=now+1;hitFrom(other,.2);
      check(Math.abs(hurtAngle+pi/2)<1e-6,'protected hit');
      damage(me,null,1,'Fall');hudDraw();
      check(!earlierHits.length&&hurtAngle==null&&!redAt(-pi/2),'fall');
      now+=2;hitFrom(front,pi);hitFrom(other,pi/2);
      spawn(me);now+=1.01;hitFrom(front,0);hudDraw();
      check(!earlierHits.length&&redAt(0)&&!redAt(pi/2),'respawn retained directions');
    });
    await page.setViewportSize({width:640,height:360});
    await page.evaluate(()=>{
      resize();me.yaw=0;hudDraw();
      const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
      if(pixel(320,110).join()!=='255,100,88,255')throw Error('compact bearing missing');
      if(pixel(320,88).join()==='255,100,88,255')throw Error('bearing covered compass');
      units[1].p.copy(me.p).add(V(0,0,8));
      damage(me,units[1],1,'Rift 30');
      actionHint='[F] SUPPLIES';hudDraw();
      if(pixel(320,219).join()!=='255,100,88,255')throw Error('action hid rear hit');
      throwing={i:0,end:now+2};actionHint='';hudDraw();
      if(pixel(320,219).join()!=='255,100,88,255')throw Error('frag hid rear hit');
    });
    await page.setViewportSize({width:640,height:320});
    await page.evaluate(()=>{
      resize();opt.mode=2;start();paused=false;now=5;me.yaw=0;
      me.pitch=-.06;me.p.set(0,0,12);pov();relay.warned=true;units[1].p.copy(me.p).add(V(0,0,-9));
      damage(me,units[1],1,'Rift 30');hudDraw();
      const pixel=Array.from(ctx.getImageData(320,132,1,1).data);
      if(pixel.join()!=='255,100,88,255')throw Error('next ring hid front hit');
    });
    assert.deepEqual(errors,[]);
    console.log('Crossfire bearings, turn, priority, fade, wrap, pellets, protection, fall and respawn passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
