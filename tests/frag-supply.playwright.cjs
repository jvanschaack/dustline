const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;window.reseed=x=>n=x;
      Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function setup(hz,hc,mode=2){
        resetKeys();reseed(13014+hz);frame=0;
        Object.assign(opt,{mode,hc,allies:0,enemies:1,diff:1,slot:0,volume:0,weather:0});
        start();now=50;ends=200;paused=false;phase='live';dt=1/hz;
        if(relay){relay.last=now;relay.until=90}
        const a=units[1];a.safe=me.safe=0;a.nextThink=now+.02;a.grenTime=now+8;
        return a
      }
      function guard(hz,hc,kind){
        const a=setup(hz,hc);
        me.p.set(0,0,-12.45);me.yaw=pi;me.pitch=-.3;
        a.p.copy(relay.spots[1]);a.yaw=pi;a.kit.r=+(kind==='finish');
        // A real cloud screens the guard from the thrower. The impact can still be heard.
        launch(a,3,V(),now);const screen=grenades[0];
        screen.p.copy(a.p);screen.p.y+=grenadeSize;screen.stuck=true;equipment();
        smoke[0].end=now+C.smoke-1;equipment();
        prime('KeyG');releaseGrenade();const g=grenades[0];
        let pack,heard,moved,started,secured;
        while(now<g.end){
          if(!pack&&kind!=='free'&&now>=50+(kind==='finish'?0:.7)){
            const p=a.p.clone();p.y+=.56;
            pack={o:new T.Group(),p,chute:new T.Group(),landed:now};packages.push(pack)
          }
          tick();
          if(a.action?.name==='Capture')started??=now;
          if(pack?.taken)secured??=now;
          if(a.escape)heard??=now;
          if(a.escape?.goal){
            moved??=now;
            check(!a.action,'held onto the crate during a dash');
            check(inZone(a),'stepped out of the ring');
            check(!visible(eye(a),eye(me)),'left the smoke for an exposed lane');
          }
        }
        check(g.stuck&&heard>=g.rattle&&moved-heard>=C.reaction[opt.diff]-1e-6,'missing impact or reaction delay');
        check(!a.dead&&a.hp<(hc?30:100)&&inZone(a),'did not survive on the point');
        if(kind==='early')check(started<heard&&!pack.taken,'early capture overrode the dash');
        if(kind==='finish')check(started<heard&&secured<=moved,'dropped nearly complete capture')
      }
      for(let hz of [45,60,144])for(let hc of [true,false])
        for(let kind of ['free','early','finish'])guard(hz,hc,kind);

      // Leave a winning defuse alone even when the impact occurs early in the hold.
      for(let tech of [0,1]){
        const a=setup(60,true,1);
        me.p.set(0,0,45);a.p.set(-1,0,-42);a.kit.r=tech;
        Object.assign(emp,{planted:true,team:0,end:now+defuseTime(a)+.1,beep:now});emp.p.copy(sites[1]);
        launch(me,0,V());const g=grenades[0];g.p.set(-1,.081,-43);
        while(now<g.end&&!a.defuses&&phase==='live'){
          tick();check(!a.escape,'interrupted a winning defuse')
        }
        check(g.stuck&&a.defuses===1&&!a.dead,'lost the defuse')
      }
    });
    assert.deepEqual(errors,[]);
    console.log('Frag escapes, supply holds, smoke cover, Relay control and winning defuses passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
