const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      const random=Math.random;
      Math.random=()=>window.fixed ? .5 : random();
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      Object.assign(opt,{mode:0,slot:3,hc:false,toggleAim:0,reduceMotion:0,allies:0,enemies:1,volume:0});
      start();paused=false;now=5;
      function reset(weapon,attachment){
        resetKeys();opt.slot=weapon;opt.kits[weapon].a=attachment;spawn(me);
        me.p.set(0,0,55);me.yaw=0;now+=1
      }
      function frame(n){for(let j=0;j<n;j++){now+=dt;control()}}
      function marks(){
        pov();check(scopeVisible(),'scope handoff');
        ctx.clearRect(0,0,960,540);drawScope(480,270,540);
        const data=ctx.getImageData(440,230,80,80).data;
        let radius=0;
        for(let i=0;i<data.length;i+=4)if(data[i]>210&&data[i+1]>145&&data[i+2]<95){
          const d=Math.hypot(i/4%80-39.5,Math.floor(i/320)-39.5);
          check(d>5,'blocked center');radius=Math.max(radius,d)
        }
        check(data[(40*80+40)*4]>200,'missing red dot');
        return radius
      }
      const stats=[];
      for(const hz of [20,30,60,144,240]){
        const n=Math.ceil(1/hz/.023);dt=1/(hz*n);
        reset(3,1);mouse[2]=true;
        for(let j=0;j<hz&&ads<=.88;j++)frame(n);
        let first=marks();
        check(first>7&&ads<1,'missing settling cue at '+hz);
        const start=ads;
        opt.hc=true;check(!marks(),'hardcore overlay');opt.hc=false;
        opt.reduceMotion=1;
        const fixed=marks();ads=.995;
        check(fixed>7&&marks()===fixed,'reduced motion');
        opt.reduceMotion=0;check(marks()<first,'cue did not narrow');
        ads=start;
        for(let j=0;j<hz&&ads<1;j++)frame(n);
        check(ads===1&&!marks(),'settled overlay');
        stats.push({hz,first});

        // One press immediately after starting, halfway through or after
        // completing the raise. Hold randomness constant for both axes.
        for(const [i,att] of [[0,0],[0,4],[3,1],[4,1]])for(const progress of [0,.001,.5,1]){
          reset(i,att);mouse[2]=progress>0;
          const count=Math.max(1,Math.ceil(progress*W[i].ads/dt));
          frame(count-1);tap=true;window.fixed=true;frame(1);window.fixed=false;
          const k=W[i].kick*(att===4?.66:1)*(1-.2*ads);
          check(me.count===1&&me.shot===now,'delayed trigger');
          check(Math.abs(kick-k)<1e-9&&Math.abs(drift-k*Math.sin(.97+i)*.64)<1e-9,
            'kick or drift '+[hz,i,att,ads]);
        }
      }
      return stats
    });
    assert.deepEqual(errors,[]);
    console.log('Scoped readiness, Hardcore, reduced motion and recoil on both axes passed',stats);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
