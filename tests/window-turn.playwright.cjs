const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      let a,pane;
      function setup(){
        Object.assign(opt,{captions:true,hc:false,mode:0,allies:0,enemies:1,slot:0,diff:1,weather:1,volume:0});
        start();phase='live';paused=false;now=10;dt=1/60;resetKeys();$('menu').hidden=true;
        a=units[1];a.p.copy(windowsByEnd[1][0]);a.yaw=pi;a.safe=0;a.grounded=true;a.ready=14;
        a.post={point:a.p.clone(),start:now,until:now+10,holding:true};
        me.p.set(-18,3.3,-28);me.grounded=true;me.kit.a=2;ads=1;drift=kick=0;
        pane=panes.find(q=>Math.abs(q.p.x+12)<.1&&q.p.y>4&&Math.abs(q.p.z+25.53)<.05)
      }
      function shoot(glass){
        const aim=pane.p.clone();if(!glass)aim.y=6.25;
        me.yaw=angle(me.p,aim);me.pitch=Math.atan2(aim.y-eye(me).y,dist(me.p,aim));
        fire(me)
      }
      function wait(n){for(let i=0;i<n;i++){now+=dt;bot(a)}}
      setup();shoot(false);wait(95);
      check(!pane.broken&&!a.shatter&&!a.target,'turned on a quiet wall impact');
      // A normal report alone must not override a sentry's viewing sector.
      for(const glass of [false,true]){
        setup();me.kit.a=0;shoot(glass);me.p.set(22,0,25);
        wait(Math.floor(C.reaction[opt.diff]/dt)-1);
        check(a.memory&&a.yaw===pi,'turned early toward a report');
        wait(60);
        check((a.yaw!==pi)===glass,'guard changed sector without broken glass');
        wait(90);check(Math.abs(wrap(a.yaw-pi))<.02,'shot extended window turn')
      }
      setup();shoot(true);
      check(pane.broken&&!me.loud&&!a.memory&&!a.target,'reported a suppressed shooter');
      check(a.shatter&&me.movementCue?.text==='Glass','missed break or caption');
      wait(Math.floor(C.reaction[opt.diff]/dt)-1);
      check(a.yaw===pi&&!a.target&&!a.memory,'instant reaction');
      wait(90);check(a.target===me,'missed visible shooter after turning');
      // Move the shooter out of sight before the guard can turn.
      setup();shoot(true);const heading=angle(a.p,pane.p);
      me.p.set(22,0,25);wait(66);
      check(!a.target&&!a.memory&&Math.abs(wrap(a.yaw-heading))<.02,'tracked source or missed window');
      wait(95);check(a.post?.holding&&Math.abs(wrap(a.yaw-pi))<.02,'abandoned post');
      setup();me.p.set(22,0,25);a.p.set(-15,0,-23);a.post.point.copy(a.p);
      breakPane(pane,V(1,0,0));
      check(!a.shatter&&!me.movementCue,'through a floor or too far away');
      setup();a.post=null;shoot(true);check(!a.shatter,'diverted a moving bot');
      setup();a.blind=now+2;shoot(true);check(!a.shatter,'blinded bot');
      setup();a.contact={p:me.p.clone(),until:now+1};shoot(true);check(!a.shatter,'overrode a callout');
      setup();me.yaw=pi;opt.captions=false;
      breakPane(pane,V(1,0,0));check(a.shatter&&!me.movementCue,'caption setting changed simulation');
      setup();me.yaw=pi;breakPane(pane,V(1,0,0));
      check(me.movementCue?.side===-1,'wrong side at impact');
      const point=a.p.clone();a.post=null;
      rally={goals:new Map([[a,point]]),end:now+10,p:point};
      me.p.set(22,0,25);wait(65);check(a.yaw===pi,'old order carried over');
      setup();a.post=null;
      rally={goals:new Map([[a,a.p.clone()]]),end:now+10,p:a.p.clone()};
      shoot(true);wait(90);check(a.target===me,'settled rally ignored glass')
    });
    assert.deepEqual(errors,[]);
    console.log('Glass, reaction delay, wall, blocked floor, rally, memory, orders and muted captions passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
