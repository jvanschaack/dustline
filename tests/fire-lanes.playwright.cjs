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
      let seed=42;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      function setup(mode,hc=true){
        Object.assign(opt,{mode,hc,allies:1,enemies:1,diff:1});
        start();now=7;phase='live';dt=1/60;paused=false;ends=200;
        const a=units[1],b=units[2];
        me.p.set(0,0,17);a.p.set(0,0,21);b.p.set(0,0,12);
        Object.assign(a,{weapon:0,yaw:0,target:b,nextThink:9,grenTime:30});
        a.kit.w=a.kit.a=0;a.ammo[0]=30;a.reserve[0]=90;
        return [a,b]
      }
      for(let mode of [0,1,2]){
        const [a,b]=setup(mode);
        bot(a);
        check(a.ammo[0]===30&&!a.burst&&!a.loud&&a.target===b,'shot through player in mode '+mode);
        me.p.x=2;now+=dt;bot(a);
        check(a.ammo[0]===29&&a.burst===1&&a.loud,'did not resume in mode '+mode)
      }
      let [a,b]=setup(0);
      a.pitch=Math.atan2(b.h*.66-a.h*.9,9);
      check(friendlyInLine(a,b),'standing player');
      me.h=C.height[2];check(!friendlyInLine(a,b),'clear above prone player');
      me.h=C.height[0];me.p.y=3.3;check(!friendlyInLine(a,b),'upper floor');
      me.p.set(0,0,11);check(!friendlyInLine(a,b),'behind opponent');
      me.p.set(0,0,17);me.dead=now;check(!friendlyInLine(a,b),'body blocked lane');
      me.dead=0;me.p.x=.6;check(!friendlyInLine(a,b),'clear rifle');
      a.weapon=4;check(friendlyInLine(a,b),'near shotgun spread');
      me.p.x=0;me.team=b.team;
      check(!friendlyInLine(a,b),'enemy counted as friend');
      b.yaw=pi;b.pitch=a.pitch;
      check(friendlyInLine(b,a),'other team got no protection');
      [a,b]=setup(0,false);bot(a);
      check(a.ammo[0]===29&&me.hp===100,'changed standard rules');
      [a,b]=setup(0);me.p.set(0,0,21);a.p.set(0,0,20);
      me.pitch=me.yaw=0;ads=1;
      fire(me);
      check(a.hp<30,'player damage disabled')
    });
    assert.deepEqual(errors,[]);
    console.log('Hardcore lanes, both squads, crossings, prone, different floors, shotguns and player responsibility passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
