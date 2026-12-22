const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:960,height:540}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.requestAnimationFrame=()=>0;
   let seed=42;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  });
  await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
  for(let [width,height] of [[960,540],[390,844],[320,300],[640,360]]){
   await page.setViewportSize({width,height});
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('footer button:not([hidden])')].every(el=>{
    let r=el.getBoundingClientRect();return r.height>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+.5
   })), 'footer '+width);
  }
  // Leaving a Relay killcam can leave the shared template hidden.
  await page.evaluate(()=>{relayRing(false).visible=false});
  await page.getByRole('button',{name:/Creek run/}).click();
  await page.keyboard.press('m');
  const result=await page.evaluate(()=>{
   const check=(v,s)=>{if(!v)throw Error(s)};
   check(drill.run&&!drill.moving&&drill.plates.length===8&&units.length===1,'launch');
   check(drill.ring.visible&&!relayRing(false).visible,'reused hidden ring or changed Relay');
   const old=profileData();
   check(old.version===1&&readProfile(old).runBest===0,'legacy profile');
   // Turn using the game's sensitivity, then sprint and shoot through the
   // normal control loop. No direct position or score changes on this run.
   let travel=0,settled=0,departures=0,started=null;
   for(let i=0;i<1500&&!finished;i++){
    let move=dist(me.p,drill.ring.position)>.86;
    let goal=move?drill.ring.position:drill.plates[drill.active].p;
    let yaw=wrap(angle(me.p,goal)-me.yaw);
    let pitch=(move?-.115:Math.atan2(goal.y-eye(me).y,dist(me.p,goal)))-me.pitch;
    let gain=.002*mix(1,.67,ads);
    turn(clamp(yaw*.18,-.067,.067)/gain,-clamp(pitch*.17,-.04,.04)/gain);
    keys.KeyW=keys.ShiftLeft=move&&Math.abs(yaw)<.34;
    mouse[2]=!move&&Math.abs(yaw)<.34;
    if(!move&&Math.abs(yaw)<.008&&ads>.98)settled++;else settled=0;
    if(settled>=10&&now>me.shot+.4){tap=true;settled=0}
    let active=drill.active;
    dt=1/60;tick();travel+=me.speed*dt;
    if(!started&&drill.shots)started=now;
    if(drill.active!==active&&!drill.inside){
     departures++;
     check(!drill.plates.some(p=>p.face.material===M.lamp),'lit from outside')
    }
    if(i%100===0)loop(last);
   }
   check(finished&&drill.hits===8&&travel>36&&departures===3,'course completion '+[travel,drill.hits,departures]);
   check(drill.splits.every(s=>s.hits===2)&&drill.bonus===Math.floor(30-now+started+1e-7)*10,'split or time');
   check(me.score===800+50*drill.centers+drill.bonus&&opt.runBest===me.score,'record');
   let saved=profileData();
   check(saved.version===2&&readProfile(saved).runBest===me.score,'profile');
   for(const bad of [-1,71,1510,null,'1200']){
    const copy=structuredClone(saved);copy.records.runBest=bad;
    check(!readProfile(copy),'accepted invalid score')
   }
   check(!readProfile({...old,version:2})&&!readProfile({...saved,version:1}),'wrong record set');
   return {points:me.score,travel,seconds:now-started}
  });
  assert.equal(await page.locator('#board tbody tr').count(),4);
  await page.keyboard.press('t');
  const guards=await page.evaluate(()=>{
   let best=opt.runBest;
   if(!drill.run||drill.shots||finished||!inCircle())throw Error('restart');
   const ring=drill.ring;
   me.p.z+=4;scoreTrigger(150);
   if(drill.active!==0||me.score||drill.outside!==1)throw Error('outside shot');
   setPlate(4);me.p.set(0,-2.4,0);scoreTrigger(150);
   if(me.score||drill.outside!==2)throw Error('under bridge shot');
   let original=label,lines=[];
   try{label=s=>lines.push(s);drillHud(320,180)}finally{label=original}
   if(!lines.includes('RING 3 ON THE BRIDGE'))throw Error('missing bridge height hint');
   resetKeys();start('run');scoreTrigger(0,true);
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}));
   for(let i=0;i<48;i++){dt=1/60;tick()}
   if(drill.ring!==ring||drill.shots||!drill.run||opt.runBest!==best)throw Error('early retry');
   scoreTrigger(100);now=ends;tick();
   return [finished,opt.runBest===best,me.score,drill.hits,ring.parent===dynamic]
  });
  assert.deepEqual(guards,[true,true,100,1,true]);
  await page.getByRole('button',{name:'Steel drill'}).click();
  assert.deepEqual(await page.evaluate(()=>[drill.run,drill.moving,drill.plates.length,courseRing.parent]),[false,false,7,null]);
  await page.reload();
  assert.equal(await page.evaluate(()=>opt.runBest),result.points);
  assert.deepEqual(errors,[]);
  console.log('Creek run, eight plates, firing rings, sprint, timer, retry, layouts and profiles passed',result)
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
