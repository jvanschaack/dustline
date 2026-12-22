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
      const random=Math.random;
      window.randomCalls=0;
      Math.random=()=>{window.randomCalls++;return random()};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const metrics=await page.evaluate(async()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      const rate=44100;
      window.AudioContext=function(){return new OfflineAudioContext(2,rate*12,rate)};
      Object.assign(opt,{mode:0,allies:1,enemies:1,weather:0,volume:100});
      start();paused=false;now=5;dt=1/60;
      me.p.set(0,0,0);me.yaw=0;units[2].safe=Infinity;
      function call(){me.awards.push(3);activate(me,3);return aircraft.at(-1)}
      me.awards.push(2);activate(me,2,V());
      air();rotorAudio();
      check(!audio&&!rotorLoop,'unexpected audio initialization');
      audioOn();rotorAudio();
      check(aircraft.length===3&&!rotorLoop,'rotors on a strike jet');
      const f=call();
      air();
      const calls=window.randomCalls;
      rotorAudio();
      const original=rotorVoices.get(f);
      for(let i=0;i<200;i++)rotorAudio();
      check(original&&original===rotorVoices.get(f),'voice reuse');
      // Turn the listener, move the aircraft overhead, then move both to a roofed room.
      const steps=[
        [1,()=>me.yaw=Math.PI],
        [2,()=>f.p.set(0,24,0)],
        [3,()=>{me.p.set(-18.5,0,15);f.p.set(-18.5,24,15)}],
        [4,()=>{me.dead=now;replay={duration:2}}],
        [5,()=>{replay.duration=0;watch=units[1];watch.p.set(0,0,0);watch.yaw=0;f.p.set(38,24,0)}],
        [6,()=>{pauseSession();check(paused&&!rotorVoices.size,'pause without another frame')}],
        [7,()=>{paused=false;opt.volume=25;audioOn()}],
        [8,()=>opt.volume=0],
        [9,()=>{opt.volume=100;audioOn();check(calls===window.randomCalls,'game RNG advanced')}],
        [10,()=>{
          me.dead=0;watch=me;replay=null;me.p.set(0,0,0);
          const other=call(),third=call();
          air();third.p.x=10;rotorAudio();
          check(rotorVoices.size===2&&rotorVoices.has(third),'nearest two patrols');
          other.hp=0;f.hp=0;air();rotorAudio();
          check(rotorVoices.size===1&&rotorVoices.has(third),'destroyed aircraft');
        }],
        [11,()=>{now+=C.heli+1;air()}]
      ];
      // Offline rendering can finish a full second before the next JS statement.
      // Defer audioOn's resume until the rotor and volume are both scheduled.
      const resume=audio.resume.bind(audio);
      audio.resume=()=>Promise.resolve();
      const breaks=steps.map(([t])=>audio.suspend(t)),rendered=audio.startRendering();
      for(let i=0;i<steps.length;i++){
        await breaks[i];
        now+=1;steps[i][1]();rotorAudio();
        if([4,6,8,11].includes(i+1))check(!rotorVoices.size,'leaked a voice at '+(i+1));
        await resume();
      }
      const buf=await rendered;
      function rms(t,channel=0){
        let sum=0,data=buf.getChannelData(channel);
        for(let i=t*rate+rate*.4;i<(t+1)*rate;i++)sum+=data[i]**2;
        return Math.sqrt(sum/(rate*.6))
      }
      const right=rms(0,1),left=rms(1),overhead=rms(2),inside=rms(3),full=rms(5,1),quiet=rms(7,1);
      check(right>rms(0)*3&&left>rms(1,1)*3,'turning');
      check(overhead>.003&&overhead<.025&&inside>0&&inside<overhead*.4,'roof');
      check(rms(2)===rms(2,1)&&rms(5)*3<full&&full>right*.75,'elevation or spectator');
      check(quiet>full*.19&&quiet<full*.31&&rms(9,1)>quiet*3,'volume');
      for(let i of [4,6,8,11])check(rms(i)+rms(i,1)===0,'not silent at '+i);
      return {right,left,overhead,inside,full,quiet}
    });
    assert.deepEqual(errors,[]);
    console.log('Rotor tracking, cover, killcam, spectating, pause, volume, voice budget and cleanup passed',metrics);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
