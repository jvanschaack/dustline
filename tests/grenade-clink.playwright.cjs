const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      const random=Math.random;window.randomCalls=0;
      Math.random=()=>{window.randomCalls++;return random()};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href,{timeout:90000});
    const levels=await page.evaluate(async()=>{
      function check(ok,message){if(!ok)throw Error(message)}
      Object.assign(opt,{mode:0,weather:0,hc:false,slot:0,allies:9,enemies:10,volume:100});
      start();paused=false;phase='live';now=5;
      me.p.set(0,0,55);me.yaw=0;
      dt=1/60;
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(2,24000,48000)}
        resume(){return Promise.resolve()}
      };
      async function render(emit,volume=100){
        audio=null;opt.volume=volume;audioOn();const before=window.randomCalls;
        emit();check(before===window.randomCalls,'cue perturbed game RNG');
        const buf=await audio.startRendering(),l=buf.getChannelData(0),r=buf.getChannelData(1);
        let peak=0,left=0,right=0,high=0;
        for(let j=1;j<l.length;j++){
          peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));
          left+=l[j]*l[j];right+=r[j]*r[j];
          high+=(l[j]-l[j-1])**2+(r[j]-r[j-1])**2;
        }
        return {peak,left,right,power:left+right,brightness:high/(left+right+1e-12)};
      }
      opt.captions=1;
      const at=(x,m='cement',speed=8,vol=100)=>render(()=>grenadeClink(V(x,.08,55),m,speed),vol);
      const left=await at(-3),right=await at(3),soft=await at(3,'cement',1.4);
      const grass=await at(3,'grass'),wood=await at(3,'wood');
      check(left.left>10*left.right&&right.right>10*right.left,'bearing');
      check(soft.power<.4*right.power&&soft.power>0,'repeated bounces');
      check(grass.brightness<wood.brightness&&wood.brightness<right.brightness,'surfaces');
      check(!(await at(22)).peak,'range');
      const wall=x=>render(()=>{me.p.set(x,0,13);grenadeClink(V(x,.08,15),'wood',7)});
      const open=await wall(-21),blocked=await wall(-18.5);
      check(blocked.power>0&&blocked.power<open.power*.2&&blocked.brightness<open.brightness*.4,'wall');
      me.p.set(0,0,55);
      check(!(await at(3,'cement',8,0)).power&&me.movementCue?.text==='Clink'&&me.movementCue.side===1,'muted caption');
      me.dead=now;watch=units[1];watch.p.set(6,0,55);watch.yaw=0;
      const watching=await at(3);
      check(watching.left>10*watching.right&&!me.movementCue,'spectating');
      replay={duration:1};check(!(await at(3)).peak,'replay');
      me.dead=0;replay=null;watch=me;
      const crowd=await render(()=>{
        for(let x=14;x>=2;x--)grenadeClink(V(x,.08,55),'cement',8);
        check(fieldCues.size===6,'voice limit');
        cancelReload(me);check(fieldCues.size===6,'reloading silenced a live grenade')
      });
      check(crowd.peak>0&&crowd.peak<.8,'mix '+crowd.peak);
      check(!(await render(()=>{grenadeClink(V(2,.08,55),'cement',8);menu()})).peak,'pause');
      paused=false;opt.volume=0;opt.hc=true;
      // A prediction has no sound. A live bounce carries a coarse side only,
      // even in Hardcore, and gives no grenade type, team or countdown.
      const hits=[],emit=grenadeClink;
      grenadeClink=(p,m,s)=>{hits.push(m);emit(p,m,s)};
      me.p.set(0,0,8);me.yaw=.93;me.pitch=-.32;
      prime('KeyG');equipment();
      check(!hits.length&&!me.movementCue,'preview sound');
      releaseGrenade();me.yaw=0;
      for(let i=0;i<30&&!hits.length;i++){now+=dt;equipment()}
      check(hits[0]==='cement'&&grenades[0].bounced&&grenades[0].rattle,'live rail');
      check(me.movementCue?.text==='Clink'&&me.movementCue.side===1,'rail side');
      check(Object.keys(me.movementCue).sort().join()==='at,level,side,text','revealing caption');
      return {peak:right.peak,wallDb:10*Math.log10(blocked.power/open.power),crowd:crowd.peak};
    });
    assert.deepEqual(errors,[]);console.log('Grenade materials, bearings, audio budget, captions, replay and live contacts passed',levels);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
