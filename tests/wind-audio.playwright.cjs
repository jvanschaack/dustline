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
      const rate=44100;
      let contexts=0;
      window.AudioContext=function(){
        contexts++;
        return new OfflineAudioContext(2,rate*14,rate)
      };
      Object.assign(opt,{weather:0,volume:100});
      start();paused=false;
      dustAudio(null,false);
      check(contexts===0,'ambient code created a context');
      audioOn();
      const calls=window.randomCalls;
      for(const weather of [0,1,2]){
        opt.weather=weather;
        dustAudio(1,false)
      }
      opt.weather=3;
      dustAudio(null,false);
      check(!dustNoise&&!dustBed,'allocated outside active storm');
      dustAudio(0,false);
      const initial=dustBed,tile=dustNoise;
      for(let j=0;j<200;j++)dustAudio(0,false);
      check(initial&&dustBed===initial,'new nodes on every frame');

      // Drive the real automation on the audio clock, including periods with no frames.
      const steps=[
        [2,()=>dustAudio(1,false)],
        [4,()=>dustAudio(1,true)],
        [6,()=>{paused=true;dustAudio(1,true)}],
        [7,()=>{paused=false;dustAudio(1,false);check(dustBed!==initial&&dustNoise===tile,'resume')}],
        [9,()=>{opt.volume=25;audioOn();dustAudio(1,false)}],
        [11,()=>{opt.volume=0;dustAudio(1,false);check(!dustBed,'mute cleanup')}],
        [12,()=>{opt.volume=100;audioOn();dustAudio(1,false)}],
        [13,()=>{dustAudio(null,false);check(!dustBed,'weather cleanup')}]
      ];
      const pauses=steps.map(([t])=>audio.suspend(t));
      const rendering=audio.startRendering();
      for(let i=0;i<steps.length;i++){
        await pauses[i];
        steps[i][1]();
        await audio.resume()
      }
      const buffer=await rendering;
      check(window.randomCalls===calls,'wind advanced game RNG');
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
      function rms(from,to,channel=left){
        let total=0;
        for(let i=Math.round(from*rate);i<Math.round(to*rate);i++)total+=channel[i]**2;
        return Math.sqrt(total/((to-from)*rate))
      }
      const calm=rms(1,2),gust=rms(3,4),inside=rms(5,6),full=rms(8,9),quiet=rms(10,11);
      check(calm>.0005&&gust>calm*1.9&&gust<.017,'gust response');
      check(inside>0&&inside<gust*.4,'shelter');
      check(rms(6.2,7)===0&&full>gust*.8,'pause or resume');
      check(quiet>full*.2&&quiet<full*.3,'master volume');
      check(rms(11.2,12)===0&&rms(12.5,13)>.001&&rms(13.2,14)===0,'stop or restart');
      check(rms(3,4,right)>gust*.75&&rms(3,4,right)<gust*1.25,'channel balance');
      let peak=0;
      for(let i=0;i<left.length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
      check(peak<.1,'wind masks combat');
      return {calm,gust,inside,full,quiet,peak}
    });
    assert.deepEqual(errors,[]);
    console.log('Storm dynamics, shelter, pause, volume, RNG and cleanup passed',levels);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
