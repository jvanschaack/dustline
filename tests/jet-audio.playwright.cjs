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
      const random=Math.random;
      window.randomCalls=0;
      Math.random=()=>{window.randomCalls++;return random()};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const metrics=await page.evaluate(async()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      function setup(){
        Object.assign(opt,{mode:0,allies:1,enemies:1,weather:0,volume:0,captions:true});
        start();resetKeys();paused=false;now=5;phase='live';dt=0;
        me.p.set(0,0,25);me.yaw=0;watch=me;me.safe=Infinity;
      }
      function strike(caller=units[2],x=0,vertical=true){
        caller.awards.push(2);activate(caller,2,V(x,0,8),vertical);
        return aircraft.at(-2);
      }
      function step(t){
        now=5+t;air();
        const calls=window.randomCalls;
        jetAudio();
        check(calls===window.randomCalls,'jet synthesis changed gameplay RNG');
      }
      setup();strike();
      step(.32);check(!me.movementCue,'caption before middle jet arrived');
      step(1.9);
      const cue=me.movementCue;
      check(cue?.text==='Jets'&&cue.side===-1,'muted approach from left');
      check(messages.some(m=>m.s==='Enemy Airstrike'),'enemy announcement');
      step(3.8);
      check(me.movementCue===cue&&!jetLoop&&!jetVoices.size,'repeated cue or muted synthesis');
      setup();me.yaw=Math.PI;strike(me);step(1.9);
      check(me.movementCue?.side===1,'friendly pass with listener turned');
      setup();opt.captions=false;strike();step(1.9);
      check(!me.movementCue,'caption setting');

      // Start audio after the announcement. Advance aircraft on the game
      // clock but keep dt at zero to isolate the flyby from bomb impacts.
      setup();const jet=strike();
      const rate=32000;
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(2,rate*7,rate)}
        resume(){return Promise.resolve()}
      };
      opt.volume=100;audioOn();
      const breaks=Array.from({length:139},(_,i)=>audio.suspend((i+1)/20));
      const rendered=audio.startRendering();
      let voice;
      for(let i=1;i<=breaks.length;i++){
        await breaks[i-1];step(i/20);
        if(i===6)check(!jetLoop,'premature synthesis');
        if(i===20)voice=jetVoices.get(jet);
        if(i>=20&&i<=110)check(voice&&jetVoices.size===1&&jetVoices.get(jet)===voice,'one continuous pass');
        await OfflineAudioContext.prototype.resume.call(audio);
      }
      const buf=await rendered;
      function rms(start,channel){
        const data=buf.getChannelData(channel);
        let total=0;
        for(let i=start*rate;i<(start+.5)*rate;i++)total+=data[i]**2;
        return Math.sqrt(total/(rate*.5));
      }
      const left=rms(1.5,0),right=rms(3.5,1);
      let peak=0;
      for(let c=0;c<2;c++)for(let x of buf.getChannelData(c))peak=Math.max(peak,Math.abs(x));
      check(left>rms(1.5,1)*2&&right>rms(3.5,0)*2,'approach and departure bearings');
      check(peak>.035&&peak<.2,'pass loudness');
      check(!jetVoices.size&&rms(6.5,0)+rms(6.5,1)===0,'audio after despawn');

      audio=null;setup();
      const far=strike(me,50),near=strike(),other=strike(me,6,false);
      opt.volume=100;audioOn();step(2.8);
      check(jetVoices.size===2&&!jetVoices.has(far),'nearest two formations');
      check([near,other].every(f=>jetVoices.get(f).source.buffer===voice.source.buffer),'shared turbine clip');
      pauseSession();check(!jetVoices.size,'pause before next frame');
      paused=false;jetAudio();check(jetVoices.size===2,'resume');
      me.dead=now;replay={duration:1};jetAudio();
      check(!jetVoices.size,'live jets in replay');
      replay.duration=0;watch=units[1];jetAudio();
      check(jetVoices.size===2&&[...jetVoices.values()].every(v=>v.listener===watch),'spectator');
      opt.volume=0;jetAudio();check(!jetVoices.size,'mute during pass');
      opt.volume=100;jetAudio();quit();check(!jetVoices.size,'quit');
      return {left,right,peak};
    });
    assert.deepEqual(errors,[]);
    console.log('Strike flyby, stereo, captions, overlap, replay and cleanup passed',metrics);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
