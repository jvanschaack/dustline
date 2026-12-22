const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let seed=42;window.calls=0;
      Math.random=()=>{window.calls++;return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const results=await page.evaluate(async()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const rate=44100;
      Object.assign(opt,{allies:0,enemies:1,volume:45,hc:false,mode:0});
      start();paused=false;now=50;me.p.set(0,0,24);me.yaw=0;
      window.AudioContext=function(){return new OfflineAudioContext(2,rate*.6,rate)};
      function init(){audio=null;audioOn()}
      async function render(play){
        init();play();
        const voices=impactSources.size;
        const buf=await audio.startRendering(),l=buf.getChannelData(0),r=buf.getChannelData(1);
        let peak=0,left=0,right=0,high=0,tail=0,first=-1;
        for(let j=0;j<l.length;j++){
          if(first<0&&Math.abs(l[j])>.0001)first=j/rate;
          peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));
          left+=l[j]**2;right+=r[j]**2;
          high+=(l[j]-(l[j-1]||0))**2;
          if(j>rate*.08)tail+=l[j]**2
        }
        return {voices,peak,left,right,high:high/left,tail:tail/left,first}
      }
      const hit=(m,d=3,a=me)=>impactSound(V(0,1.62,24-d),m,a);
      const calls=window.calls,shot=await render(()=>gunshot(0,me.p,false)),levels={};
      for(const m of ['wood','dirt','brick','steel']){
        const near=await render(()=>hit(m)),far=await render(()=>hit(m,28));
        check(near.left>shot.left*.005&&near.left<shot.left*.04,m+' balance');
        check(far.left>0&&far.left<near.left*.15&&far.first>near.first+.06,m+' distance');
        levels[m]=near
      }
      check(levels.brick.high>levels.dirt.high*3&&levels.steel.tail>levels.wood.tail*20,'material signatures');
      const stereo=await render(()=>impactSound(V(3,1.62,24),'wood',me));
      check(stereo.right>stereo.left*10,'stereo direction');
      const silent=await render(()=>{
        opt.volume=0;hit('steel');opt.volume=45;
        paused=true;hit('brick');paused=false;
        me.dead=now;replay={duration:2};hit('dirt');replay=null;me.dead=0;
        me.nextPass=now+.1;hit('wood',3,units[1]);me.nextPass=0;hit('tin',41)
      });
      check(!silent.voices&&!silent.peak,'mute, pause, replay, pass or cutoff');
      const burst=await render(()=>{
        for(let i=0;i<500;i++)hit('steel',3,i%2?me:units[1])
      });
      check(burst.voices===2&&burst.peak<shot.peak,'overlapping bot shots');
      // Advance the actual Web Audio clock through an SMG burst in a crowded lane.
      init();
      const steps=Array.from({length:8},(_,i)=>audio.suspend(.02+i/15));
      const rendering=audio.startRendering();
      let maxVoices=0;
      for(const step of steps){
        await step;
        gunshot(1,me.p,false);hit('tin');
        for(let j=0;j<19;j++)hit('brick',3,units[1]);
        maxVoices=Math.max(maxVoices,impactSources.size);
        await audio.resume()
      }
      const mix=await rendering;
      check(maxVoices>=2&&maxVoices<=7&&mix.getChannelData(0).every(n=>Math.abs(n)<1),'sustained burst');
      check(window.calls===calls,'impact audio consumed combat RNG');
      const cancelled=await render(()=>{hit('brick');menu()});
      check(!cancelled.peak&&!cancelled.voices,'pending sound survived pause');

      // Fire real rounds at solid wood, a pump post, brick and a penetrable shed.
      paused=false;
      function fireAt(x,z,yaw,pitch,kind,weapon=0){
        init();spawn(me);now+=1;me.p.set(x,0,z);me.yaw=yaw;me.pitch=pitch;ads=1;
        me.weapon=weapon;me.ammo[weapon]=8;fire(me);
        const sources=[...impactSources];
        check(sources.length===1&&sources[0].buffer===impactClip(kind),kind+' shot')
      }
      fireAt(13.1,-20.1875,0,0,'wood');
      fireAt(35,14,pi/2,0,'metal');
      fireAt(-16.2,24,0,0,'stone',4);
      fireAt(-52.925,-38,0,0,'metal');
      const wall=trace(eye(me),dir(0),42,.73);
      check(wall.entry.m==='tin'&&wall.obj.m==='cement'&&wall.entry.t<wall.t&&wall.loss<1,'first contact changed penetration');
      // The visible floor, footfalls and weapon debris should agree across thresholds.
      // Once a pool fills the next impact wraps to its first slot.
      const latest=({list,i})=>list.at(i?(i-1)%list.length:-1).o;
      const original=footstep;
      for(const [type,x,z,w,d] of layout){
        const wood=type==='farm'||type==='barn';
        const sample=(z,expected)=>{
          const at=V(x,0,z);
          check(clear(x,0,z,1.8)&&floorAt(x,z,0)===0,'floor seam at '+type);
          let step;
          footstep=(actor,kind)=>{step=kind};
          me.p.copy(at);me.foot=0;me.move.set(0,0,-4);dt=1/60;
          movement(me,dir(0),4);
          footstep=original;
          check(step===expected,'footstep at '+[type,x,z,step,expected]);
        };
        fireAt(x,z,0,-1.4,wood?'wood':'stone');
        const chip=latest(pools[wood?'wood':'dust']);
        check(Math.abs(chip.position.x-x)<.1&&Math.abs(chip.position.z-z)<.5,'missing floor hit at '+type);
        check(chip.position.y>=0&&chip.position.y<.004,'floor debris height at '+type);
        sample(z,wood?'wood':'stone');
        sample(z+d/2-.5,wood?'wood':'stone');
        sample(z+d/2+.5,'soil');
      }
      // Check both back roads, unpaved ground, and the separate bridge colliders.
      for(const [x,z,kind] of [[40,-24,'stone'],[-40,24,'stone'],[0,3,'stone'],[-39,3,'stone']]){
        fireAt(x,z,0,-1.4,kind);
      }
      check(roomSurface(V(42,0,37),'grass')==='cement','road over shed interior');
      for(const x of [-40,0,40])for(const sign of [-1,1]){
        check(roomSurface(V(x,0,sign*10),'grass')==='road','road lip at '+x);
        check(roomSurface(V(x,0,sign*9.99),'dirt')==='dirt','road in creek at '+x);
        check(roomSurface(V(x+sign*4,0,24),'grass')==='grass','road shoulder at '+x);
      }
      for(const x of [0,5])for(const pitch of [-1.4,-.65,-.19]){
        fireAt(x,24,0,pitch,x?'soil':'stone');
        const mark=latest(pools.dust).position;
        check(mark.y>=0&&mark.y<.004,'buried or floating ground hit at '+[x,pitch]);
        const trail=pools.trace.list.at(-1).o;
        check(Math.abs(trail.position.distanceTo(mark)-trail.scale.z/2)<.005,'tracer missed impact');
      }
      init();spawn(me);now+=1;me.p.set(0,0,24);me.yaw=0;ads=1;
      units[1].p.set(0,0,21);fire(me);
      check(units[1].hp<100&&!impactSources.size,'duplicated soldier hit');
      init();start(true);now=10;ads=1;
      const p=drill.plates[drill.active].p;
      me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y-eye(me).y,dist(me.p,p));
      fire(me);check(drill.hits&&!impactSources.size,'duplicated plate hit');
      return Object.fromEntries(Object.entries(levels).map(([k,v])=>[k,Math.round(10*Math.log10(v.left/shot.left))]))
    });
    assert.deepEqual(errors,[]);
    console.log('Rendered impacts vs local rifle at 3 m (dB), cooldowns, pellets, penetration, plates and mute passed',results)
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
