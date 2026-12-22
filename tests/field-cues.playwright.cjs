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
      // Keep real tick, reload, firing and switch logic, disable voluntary AI actions.
      bot=()=>{};
      const a=units[1],play=weaponCue,events=[];
      weaponCue=(kind,actor=me)=>{if(actor===a)events.push([kind,now])};
      function setup(i,q=1){
        cancelReload(a);a.weapon=i;a.kit.w=i;a.kit.q=q;a.kit.a=0;
        a.ammo[i]=0;a.reserve[i]=i===4?2:200;a.ready=a.cycle=a.nextShot[i]=0;
        a.p.set(4,0,55);a.target=me;a.yaw=a.pitch=0;events.length=0;
      }
      function advance(time){for(let j=0;j<Math.ceil(time/dt);j++)tick()}
      function expect(list){
        const seen=events.map(e=>e[0]).join();
        check(seen===list,'expected '+list+', heard '+seen);
      }
      for(const hz of [45,144]){
        dt=1/hz;setup(0,hz===45?1:0);reload(a);
        const t=now,duration=a.reloadTime;
        advance(duration+.1);expect('release,slide,seat,ready');
        [.18,.595,.78,1].forEach((f,j)=>{
          const lag=events[j][1]-t-duration*f;
          check(lag>=-1e-6&&lag<=dt+1e-6,'mistimed cue '+j);
        });
        setup(4);reload(a);advance(1.4);expect('shell,ready,shell,ready');
        setup(4);a.ammo[4]=1;reload(a);advance(.23);fire(a);advance(1);expect('shell,pump');
        setup(3);a.ammo[3]=1;fire(a);advance(.6);expect('bolt');
        setup(0);reload(a);advance(a.reloadTime*.21);equipWeapon(a,5);advance(3);expect('release');
      }
      setup(0);weaponCue=play;watch=me;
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
      const at=(x,volume)=>render(()=>{a.p.set(x,0,55);weaponCue('seat',a)},volume);
      const local=await render(()=>weaponCue('seat')),l=await at(-4),r=await at(4),half=await at(4,50);
      check(l.left>10*l.right&&r.right>10*r.left,'wrong bearing');
      check(r.peak<local.peak*.65&&Math.abs(r.power/half.power-4)<.01,'mix or volume scaling');
      const far=await at(14);
      check(far.power>0&&far.power<r.power*.1&&!(await at(18)).peak,'range attenuation');
      check(!(await at(4,0)).peak,'mute');
      me.dead=now;watch=units[2];watch.p.set(8,0,55);watch.yaw=0;
      const watched=await at(4);check(watched.left>10*watched.right,'spectator bearing');
      me.dead=0;watch=me;
      const wall=x=>render(()=>{me.p.set(x,0,13);a.p.set(x,0,15);weaponCue('seat',a)});
      const open=await wall(-21),blocked=await wall(-18.5);
      check(blocked.power>0&&blocked.power<open.power*.2&&blocked.brightness<open.brightness*.3,'wall filtering');
      me.p.set(0,0,55);a.p.set(4,0,55);
      const quiet=await render(()=>{
        paused=true;weaponCue('seat',a);paused=false;
        me.dead=now;replay={duration:2};weaponCue('seat',a);me.dead=0;replay=null;
        weaponCue('bolt',a);cancelReload(a);
      });
      check(!quiet.peak,'pause, replay or interruption leak');
      const crowd=await render(()=>{
        weaponCue('seat');
        for(const u of units.slice(1)){u.p.set(10-u.id*.4,0,55);weaponCue('seat',u)}
        check(fieldCues.size===6&&[...fieldCues.values()].some(c=>c.actor===units[19]),'voice priority');
        check(cueSources.size===1,'lost player cue');
        stopWeaponCues(me);check(fieldCues.size===6,'player cancelled other soldiers');
      });
      check(crowd.peak>0&&crowd.peak<.7,'crowd mix');
      check(!(await render(()=>{weaponCue('pump',a);stopCombatAudio()})).peak,'cleanup');
      return {local:local.peak,remote:r.peak,crowd:crowd.peak,wallDb:10*Math.log10(blocked.power/open.power)};
    });
    assert.deepEqual(errors,[]);console.log('Remote weapon cues passed',levels);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
