const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:480}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      window.seedShots=59;
      Math.random=()=>((window.seedShots=Math.imul(window.seedShots,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      function setup(side=1){
        resetKeys();Object.assign(opt,{mode:3,hc:false,allies:0,enemies:1,diff:1,volume:0,slot:0});
        window.seedShots=59;start(false,side);paused=false;phase='live';round=2;
        now=570;ends=600;dt=1/60;score=[24,24];frame=0;
        const a=units[1];issueKit(a,defaults(0));
        a.p.set(0,0,21*side);a.yaw=side>0?0:pi;a.nextThink=0;
        me.p.set(0,0,15*side);me.yaw=side>0?pi:0;
        return a
      }
      function dry(a){
        a.ammo[5]=a.reserve[5]=a.reserve[a.kit.w]=a.ammo[a.kit.w]=0
      }
      function land(){
        for(let i=0;i<540&&!packages.length;i++){now+=dt;air()}
        check(packages.length===1,'no supplies');
        return packages[0]
      }
      // An actual kill just before the next assignment leaves time to start
      // the hold. It cannot finish before the buzzer, but the radio is close.
      for(const side of [1,-1])for(const last of [true,false]){
        const a=setup(side);
        a.awards.push(1);activate(a,1);const box=land();
        if(last){dry(a);a.ammo[a.kit.w]=1}
        now=ends-2.9;me.lastHit=now-.8;me.hp=15;
        let started=false,assigned=false;
        for(let i=0;i<180&&!finished;i++){
          tick();if(a.action?.name==='Capture')started=true;
          if(a.radio?.until>now)assigned=true;
        }
        check(a.kills===1&&started&&assigned,'expected kill, hold and assignment');
        check(finished&&a.taken===1&&score[1]===25&&!box.taken,'crate cost the winning radio');
        if(last)check(a.reserve[a.kit.w]===mag(a,a.kit.w),'missing last-shot refill');
      }
      function runner(){
        const a=setup();me.p.set(42,0,-52);
        a.awards.push(1);activate(a,1);const box=land();dry(a);
        dropAmmo({p:V(0,0,16),yaw:0},a.team);
        return [a,box,pouches[0]]
      }
      let [a,box,f]=runner();
      check(interact(a)&&!a.radio,'unassigned runner knew about the radio');
      salvageOrders();
      check(a.radio===f&&!interact(a)&&!a.action,'match point while time remains');
      [a,box,f]=runner();
      f.team=0;salvageOrders();
      check(!interact(a),'ignored a match point save');
      score=[21,24];
      check(interact(a),'ordinary save broke resupply');
      f.team=1;now+=C.capture-.1;
      check(interact(a),'gave up a nearly complete hold with time to spare');
      [a,box,f]=runner();score=[7,6];salvageOrders();
      for(let i=0;i<190&&!box.taken;i++)tick();
      check(box.taken&&a.reserve[0]===reserveCap(a,0),'ordinary resupply interrupted');
      [a,box,f]=runner();score=[7,6];f.until=now+2;salvageOrders();
      for(let i=0;i<120&&!a.taken;i++)tick();
      check(a.taken===1&&!box.taken,'expired before crate');
      [a,box,f]=runner();salvageOrders();f.until=now+.05;
      check(interact(a),'abandoned crate for unreachable radio');
      [a,box,f]=runner();score=[7,6];round=1;ends=now+C.time/2+2;salvageOrders();
      check(!interact(a),'missed halftime deadline');
      [a,box,f]=runner();score=[7,6];ends=now+2;salvageOrders();
      check(!interact(a),'missed match clock');
      // Empty primary guidance only points to supplies the player can use.
      a=setup();a.p.set(40,0,-50);me.p.set(0,0,21);me.yaw=0;
      const hints=()=>{
        const draw=ctx.fillText,lines=[];
        try{ctx.fillText=s=>lines.push(s);weaponHint(me,320,280)}
        finally{ctx.fillText=draw}
        return lines.join(' ');
      };
      me.ammo[0]=me.reserve[0]=0;
      check(hints().includes('[2]  SKIFF'),'lost backup hint');
      dry(me);dropAmmo({p:V(0,0,13),yaw:0},1);
      check(hints().includes('[V]')&&!hints().includes('red radio'),'save is not ammo');
      a.awards.push(1);activate(a,1);
      check(!hints().includes('inbound'),'revealed an enemy delivery');
      aircraft.length=0;
      me.awards.push(1);
      check(hints().includes('[4]'),'wrong supply key');
      ends=now+4;
      check(!hints().includes('Call supply'),'no time for a fresh delivery');
      ends=600;
      me.kit.s=[0,2,3];me.bonus=1;
      check(hints().includes('[6]'),'wrong bonus key');
      activate(me,1);
      check(hints().includes('inbound'),'drop in flight');
      box=land();me.p.z=25;
      check(hints().includes('supplies'),'landed crate');
      dropAmmo({p:V(0,0,22),yaw:0},0);
      check(hints().includes('red radio'),'scoring radio not offered');
      me.p.z=21;keys.KeyF=true;
      for(let i=0;i<190&&!box.taken;i++){now+=dt;interact(me)}
      check(box.taken&&me.reserve[0]===reserveCap(me,0),'manual capture overridden');
    });
    assert.deepEqual(errors,[]);
    console.log('Salvage last-shot finish, deadlines, ordinary resupply, manual capture and dry weapon hints passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
