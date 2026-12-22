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
    const result=await page.evaluate(()=>{
      const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
      const labels=[],tones=[];
      const draw=label;
      label=(s,...args)=>{labels.push(s);draw(s,...args)};
      sound=f=>tones.push(f);
      weaponCue=kind=>tones.push(kind);
      function hint(){labels.length=0;weaponHint(me,150,150);return labels[0]}
      function setup(slot,hz=60){
        resetKeys();Object.assign(opt,{slot,allies:0,enemies:1});
        start();paused=false;phase='live';dt=1/hz;now=5;
        units[1].p.set(-48,0,-52);units[1].nextThink=50;
        me.kit.q=1;me.kit.l=0;me.ammo[slot]=1;fire(me);now+=.15;
        press('KeyR');tones.length=0;
      }
      let timing=[];
      for(let i of [3,4])for(let hz of [45,60,144,240]){
        setup(i,hz);
        const queued=hint(),legal=me.nextShot[i]-.32,before=me.reserve[i];
        while(now<legal+.1&&!me.reload)tick();
        const elapsed=now-legal;
        while(me.ammo[i]===0&&now<10)tick();
        timing.push([queued==='RELOAD QUEUED',elapsed>=0&&elapsed<dt+.00001,
          me.ammo[i]===(i===4?1:mag(me,i)),me.reserve[i]+me.ammo[i]===before]);
      }
      setup(3);press('Digit2');for(let i=0;i<80;i++)tick();
      const swapped=[me.reload,me.reloadQueued,tones.includes(402),tones.includes(445),tones.filter(t=>typeof t==='string')];
      function shell(cancel){
        setup(4);const before=me.reserve[4];
        while(!me.reload&&now<7)tick();
        now=me.reload-.28;viewModel();
        const visible=magazine.visible&&hint().startsWith('SHELL');
        now=me.reload-.065;tap=true;tick();
        if(cancel)resetKeys();
        tones.length=0;
        for(let i=0;i<6;i++)tick();
        viewModel();
        const state=[visible,me.ammo[4],before-me.reserve[4],me.shot>5,!!me.reload,tones.includes(445)];
        // The next shell makes a sound only when its own insertion starts.
        for(let i=0;i<10;i++)tick();
        return [...state,tones.filter(t=>typeof t==='string')];
      }
      const fired=shell(false),cancelled=shell(true);
      setup(0);me.ammo[0]=me.reserve[0]=me.reload=0;me.reloadQueued=false;
      const hints=[hint()];me.ammo[5]=me.reserve[5]=0;hints.push(hint());
      actionHint='[F]  DEFUSE';press('KeyG');now+=2;
      hints.push(hint());me.awards=[2];activate(me,2);
      return {timing,swapped,fired,cancelled,hints,targeting};
    });
    assert.deepEqual(result,{
      timing:Array(8).fill([true,true,true,true]),
      swapped:[0,false,false,false,['swap']],fired:[true,0,1,true,false,false,['ready']],
      cancelled:[true,1,1,false,true,false,['ready','shell']],
      hints:['[2]  SKIFF','NO AMMO','FRAG    1.3s'],targeting:-1
    });
    assert.deepEqual(errors,[]);
    console.log('Queued sniper and shotgun reloads, shell interruption, ammo, swap audio and active fuse passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
