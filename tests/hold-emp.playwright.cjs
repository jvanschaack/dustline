const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:640,height:360}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=59;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)};
      function setup(side=1,enemies=2,allies=0){
        resetKeys();Object.assign(opt,{mode:1,hc:false,allies,enemies,diff:1,volume:0});
        start(false,side);$('menu').hidden=true;paused=false;phase='live';now=50;ends=140;dt=1/60;
        const [player,a,b]=units;
        player.p.set(0,0,49*side);
        a.p.set(0,0,40.2*side);a.yaw=side===1?Math.PI:0;
        b.dead=now-1;b.down=true;b.p.set(16,0,40*side);
        return units.slice(1)
      }
      // The operator is behind the spawn wall. Plant normally and watch
      // the approach instead of leaving to fetch the casualty 16 m away.
      for(const side of [1,-1]){
        const [a,b]=setup(side);
        emp.carrier=a;ends=now+5;
        check(!visible(eye(me),eye(a)),'approach not hidden');
        for(let i=0;i<150&&!emp.planted;i++)tick();
        check(emp.planted&&emp.team===a.team,'no plant');
        for(let i=0;i<170;i++){
          tick();
          check(!a.aid&&!a.action&&dist(a.p,emp.p)<5,'last guard left the EMP')
        }
        check(b.down&&!a.target&&orders(a)===guardPost(a),'wrong post')
      }
      function arm(team=1){
        Object.assign(emp,{planted:true,team,carrier:null,end:now+C.fuse,p:sites[1-team].clone()});
        now+=dt
      }
      const [a,b,c]=setup(1,3);
      c.dead=now;c.down=false;
      planRescues();check(a.aid===b,'pre-plant aid');
      arm();planRescues();check(!a.aid,'stale approach after plant');
      b.p.set(8,0,42);now+=dt;planRescues();
      check(a.aid===b,'rescue at 8 m');
      b.p.x=8.05;now+=dt;planRescues();check(!a.aid,'outside 8 m');
      c.down=true;c.p.set(0,0,41.5);now+=dt;planRescues();
      check(a.aid===c&&interact(a,c),'older distant casualty blocked nearby rescue');
      now+=C.revive+.01;interact(a,c);check(!c.dead&&a.revives===1,'nearby rescue failed');

      // A second attacker covers the device. Losing that cover during
      // the hold must not discard an already committed rescue.
      a.p.set(0,0,27.5);b.p.set(0,0,26);now+=dt;planRescues();
      check(a.aid===b&&interact(a,b),'spare attacker cannot rescue');
      c.dead=now;now+=dt;planRescues();
      check(a.aid===b&&rescuer(b)===a,'interrupted existing hold');
      now+=C.revive+.01;interact(a,b);
      check(!b.dead&&a.revives===2,'distant hold never completed');

      const [ally]=setup(1,1,1);
      arm(0);me.p.set(0,0,-27.5);ally.p.set(0,0,-26);ally.dead=now;ally.down=true;
      keys.KeyF=true;interact(me);
      check(rescuer(ally)===me,'player rescue blocked')
    });
    assert.deepEqual(errors,[]);
    console.log('Both Cyber sites, solo guard, rescue distance, reassignment, ongoing holds and manual rescue passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
