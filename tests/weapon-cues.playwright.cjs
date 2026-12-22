const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:854,height:480}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(async()=>{
      function check(ok,message){if(!ok)throw Error(message)}
      const play=weaponCue,events=[];
      weaponCue=kind=>events.push([kind,now]);
      function setup(i,hz=60){
        resetKeys();
        Object.assign(opt,{mode:0,hc:false,allies:0,enemies:0,slot:i===5?0:i});
        start();paused=false;now=5;dt=1/hz;
        me.p.set(0,0,21);me.yaw=me.pitch=0;me.kit.q=1;
        if(i===5){swap(5);now+=.2}
        events.length=0;
      }
      function advance(time){for(let j=0;j<Math.ceil(time/dt);j++)tick()}
      function expect(list){
        const seen=events.map(e=>e[0]).join();
        check(seen===list,'expected '+list+', heard '+seen);
      }
      for(let i of [0,1,2,3,5])for(let fast of [false,true]){
        setup(i,fast?45:144);
        opt.reduceMotion=fast;me.kit.q=fast?0:1;me.ammo[i]=fast?1:0;
        reload(me,true);
        const t=now,duration=me.reloadTime;
        advance(duration+.1);expect('release,slide,seat,ready');
        [.18,.595,.78,1].forEach((f,j)=>{
          const lag=events[j][1]-t-duration*f;
          check(lag>=-1e-6&&lag<=dt+1e-6,'mistimed stage '+j+' on weapon '+i);
        });
        check(me.ammo[i]===mag(me,i),'refill lost');
      }
      setup(4);me.ammo[4]=0;me.reserve[4]=2;reload(me);
      advance(1.4);expect('shell,ready,shell,ready');
      check(me.ammo[4]===2&&!me.reserve[4],'per-shell accounting');
      setup(4);me.ammo[4]=1;reload(me);advance(.23);tap=true;advance(1);
      expect('shell,pump');check(!me.reload&&!me.ammo[4],'shell interruption');
      setup(3);tap=true;advance(.4);expect('bolt');
      setup(3);tap=true;advance(.16);swap(5);advance(.6);expect('swap');
      setup(0);me.ammo[0]=1;reload(me);advance(.41);swap(5);advance(2);expect('release,swap');
      setup(0);me.ammo[0]=1;reload(me);advance(.41);prime('KeyG');advance(2);expect('release');
      setup(0);me.ammo[0]=0;tap=true;advance(.5);expect('release');
      setup(0);me.ammo[0]=1;me.reserve[0]=0;
      mouse[0]=tap=true;advance(1);expect('dry');
      mouse[0]=false;tick();tap=true;tick();expect('dry,dry');
      setup(5);me.ammo[5]=me.reserve[5]=0;
      tap=true;tick();tap=true;tick();expect('dry,dry');

      // Render through the same master, trim and peak limiter as the live game.
      setup(0);weaponCue=play;
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(2,24000,48000)}
        resume(){return Promise.resolve()}
      };
      async function render(emit,volume=80){
        audio=null;opt.volume=volume;audioOn();emit();
        const b=await audio.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1);
        let peak=0,power=0,tail=0;
        for(let i=0;i<l.length;i++){
          check(Number.isFinite(l[i])&&l[i]===r[i],'local cue channel mismatch');
          peak=Math.max(peak,Math.abs(l[i]));power+=l[i]*l[i];
          if(i>9600)tail+=l[i]*l[i];
        }
        return {power,peak,tail};
      }
      const shot=await render(()=>gunshot(0,me.p,false));
      for(const kind of Object.keys(cueParts)){
        const cue=await render(()=>{
          check(weaponClip(kind)===weaponClip(kind),'uncached '+kind);
          weaponCue(kind);
        });
        check(cue.peak>.035&&cue.peak<shot.peak*.65&&cue.power<shot.power*.3,'mix '+kind);
        if(kind==='bolt'||kind==='pump')check(cue.tail>0,'missing return stroke');
      }
      const loud=await render(()=>weaponCue('dry')),soft=await render(()=>weaponCue('dry'),40);
      check(Math.abs(loud.power/soft.power-4)<.01,'volume scaling');
      check(!(await render(()=>weaponCue('dry'),0)).peak,'mute');
      const blocked=await render(()=>{
        paused=true;weaponCue('dry');paused=false;
        me.dead=now;replay={duration:2};weaponCue('seat');
        me.dead=0;replay=null;weaponCue('pump');menu();
      });
      check(!blocked.peak&&!cueSources.size,'pause or replay leak');
      paused=false;
      const cancelled=await render(()=>{
        weaponCue('bolt');equipWeapon(me,5);
        for(let i=0;i<12;i++)weaponCue('dry');
        check(cueSources.size===4,'unbounded voices');
        beginReplay(null,'Fall');
      });
      check(!cancelled.peak&&!cueSources.size,'live sounds over replay');
    });
    assert.deepEqual(errors,[]);
    console.log('Mechanical cue timing, shell interruption, dry trigger, swap, offline mix and cleanup passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
