const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const checks=await page.evaluate(async()=>{
      Object.assign(opt,{allies:0,enemies:1,volume:45});
      start();paused=false;now=5;
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(2,44100,44100)}
        resume(){return Promise.resolve()}
      };
      async function render(play,x=0,z=8){
        me.p.set(x,0,z);me.yaw=0;me.nextPass=0;
        audio=null;audioOn();play();
        let buf=await audio.startRendering(),left=0,right=0,high=0,peak=0;
        const l=buf.getChannelData(0),r=buf.getChannelData(1);
        for(let i=0;i<l.length;i++){
          left+=l[i]**2;right+=r[i]**2;high+=(l[i]-(l[i-1]||0))**2;
          peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
        }
        return {left,right,high:high/left,peak}
      }
      const shot=(x,z,y=0)=>gunshot(0,V(x,y,z),false,false,y?0:1.62);
      const own=await render(()=>gunshot(0,me.p,false));
      const quiet=await render(()=>gunshot(0,me.p,true));
      const open=await render(()=>shot(-21,15),-21,13);
      const wall=await render(()=>shot(-18.5,15),-18.5,13);
      const up=await render(()=>shot(0,8,24));
      const left=await render(()=>shot(-2,8));
      const right=await render(()=>shot(2,8));
      const replayed=await render(()=>gunshot(0,V(-48,0,52),false,true));
      const pass=(x,t=15)=>flyby(V(x,1.62,-4),V(0,0,1),t);
      const near=await render(()=>{pass(.55);pass(-.55)});
      const stopped=await render(()=>{pass(.55,10);pass(2)});
      const background=await render(()=>{
        me.dead=now;replay={duration:2};
        sound(445,.1,.24,units[1].p,.6);shot(0,6);
        me.dead=0;replay=null;
      });
      opt.volume=0;
      const muted=await render(()=>{shot(0,6);pass(.55);sound(440,.1,1)});
      opt.volume=100;
      const squad=await render(()=>{
        for(let i=0;i<19;i++)gunshot(i%6,V(((i%5)-2)*1.35,0,4-i*.43),false,false,1.62);
      });
      return {
        suppressor:quiet.left>0&&quiet.left<own.left*.15,
        cover:wall.left>0&&wall.left<open.left*.3&&wall.high<open.high*.2,
        altitude:up.left<open.left*.3,
        stereo:left.left>left.right*10&&right.right>right.left*10,
        replay:replayed.left>own.left*.85&&replayed.left===replayed.right&&background.peak===0,
        flyby:near.right>0&&near.right>near.left*10&&stopped.peak===0,
        mute:muted.peak===0,limit:squad.peak>.75&&squad.peak<1,
        cache:reports.size===6&&weaponReport(0,false)===weaponReport(0,false)
      };
    });
    for(const [k,v] of Object.entries(checks))assert.equal(v,true,k);
    assert.deepEqual(errors,[]);
    console.log('Rendered stereo, cover, height, suppressor, near miss, replay, mute and peak control passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
