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
    const levels=await page.evaluate(async()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      check(rainSheltered(V(0,-1,0))&&!rainSheltered(V(0,1,0)),'bridge shelter');
      const rate=44100;
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(2,17*rate,rate)}
        // Queue all source starts and gain changes before releasing each block.
        resume(){return Promise.resolve()}
      };
      Object.assign(opt,{mode:0,allies:1,enemies:1,volume:100});
      start();paused=false;now=5;opt.weather=4;
      me.p.set(0,0,55);camera.position.copy(eye(me));
      rainAudio();
      check(!audio&&!rainTaps,'rain created an audio context');
      audioOn();
      for(let weather=0;weather<4;weather++){opt.weather=weather;rainAudio()}
      opt.weather=4;opt.volume=0;rainAudio();
      check(!rainBed&&!rainTaps&&!dustNoise,'allocated outside audible rain');
      const calls=window.randomCalls;
      opt.volume=100;rainAudio();
      const original=rainBed,taps=rainTaps,tile=dustNoise;
      for(let i=0;i<200;i++)rainAudio();
      check(original===rainBed&&rainBed.sources.length===2&&!rainBed.roof,'rain voice budget');
      const steps=[
        [2,()=>{me.dead=now;replay={duration:3};watch=units[1];camera.position.set(19,1.6,-24)}],
        [4,()=>{
          check(rainBed.roof&&rainBed===original,'replay camera did not enter barn');
          replay=null;me.dead=0;watch=me;camera.position.copy(eye(me))
        }],
        [5,()=>{check(!rainBed.roof,'leaving cover');footstep(me,'stone','land')}],
        [5.5,()=>gunshot(0,V(0,1.62,40),false)],
        [6,()=>gunshot(0,V(-6,1.62,55),false)],
        [6.5,()=>{pauseSession();check(paused&&!rainBed,'hidden pause still sounding')}],
        [7,()=>paused=false],
        [9,()=>{
          check(rainBed!==original&&rainTaps===taps&&dustNoise===tile,'resume cache');
          opt.volume=25;audioOn()
        }],
        [11,()=>opt.volume=0],
        [12,()=>{check(!rainBed,'mute cleanup');opt.volume=100;audioOn()}],
        [14,()=>opt.weather=3],
        [16,()=>{check(!rainBed&&dustBed&&dustNoise===tile,'handoff to dust');opt.weather=0}]
      ];
      const breaks=steps.map(([t])=>audio.suspend(t)),rendered=audio.startRendering();
      for(let i=0;i<steps.length;i++){
        await breaks[i];
        steps[i][1]();
        if(!paused){rainAudio();dustAudio(opt.weather===3?.5:null,false)}
        await OfflineAudioContext.prototype.resume.call(audio)
      }
      const buf=await rendered;
      check(window.randomCalls===calls,'weather advanced game RNG');
      function measure(from,to,ch=0){
        const data=buf.getChannelData(ch);
        let sum=0,edge=0,peak=0;
        for(let i=Math.round(from*rate);i<Math.round(to*rate);i++){
          sum+=data[i]**2;edge+=(data[i]-data[i-1])**2;peak=Math.max(peak,Math.abs(data[i]))
        }
        return {rms:Math.sqrt(sum/((to-from)*rate)),edge:edge/sum,peak}
      }
      const open=measure(.6,2),roof=measure(2.6,4),full=measure(7.5,9).rms,quiet=measure(9.5,11).rms;
      check(open.rms>.002&&open.rms<.009&&open.peak<.1,'rain level');
      check(roof.rms>open.rms*.2&&roof.rms<open.rms*.95&&roof.edge<open.edge*.6,'roof tone');
      check(Math.abs(measure(.6,2,1).rms/open.rms-1)<.2,'stereo balance');
      check(measure(5,5.2).peak>open.peak&&measure(5.5,5.8).rms>open.rms&&
        measure(6,6.3).peak>open.peak*2,'masked cues');
      check(full>open.rms*.8&&quiet>full*.2&&quiet<full*.3,'resume or volume');
      check(measure(6.7,7).peak+measure(11.2,12).peak+measure(16.2,17).peak===0,'leaked ambience');
      check(measure(12.5,14).rms>.002&&measure(14.5,16).rms>.001,'weather restart');
      return {open,roof,full,quiet}
    });
    assert.deepEqual(errors,[]);
    console.log('Rain, replay shelter, mix, pause, volume, weather handoff and RNG passed',levels);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
