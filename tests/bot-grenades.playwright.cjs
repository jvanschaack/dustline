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
      function setup(i,hc=true){
        Object.assign(opt,{mode:0,hc,allies:1,enemies:1,diff:1});
        start();now=12;phase='live';dt=1/60;paused=false;
        const [,a,b]=units;
        me.p.set(2.8,0,-4);a.p.set(0,0,14);b.p.set(0,0,-2);
        Object.assign(a,{weapon:0,yaw:0,target:b,nextThink:99,grenTime:0,lethal:1});
        a.kit.w=0;a.kit.l=i;a.ammo[0]=30;a.reserve[0]=90;
        return [a,b]
      }
      // There is a clean shot through the doorway in both directions, but
      // the high lob hits the farmhouse ceiling or the wall over the door.
      for(const i of [0,1])for(const inside of [true,false])for(const hc of [true,false]){
        const [a,b]=setup(i,hc);
        me.p.set(-19,0,17.8);a.p.set(-21,0,inside?16:10);b.p.set(-21,0,inside?2:30);
        a.yaw=angle(a.p,b.p);bot(a);
        check(!grenades.length&&a.lethal===1&&a.shot===now,'unsafe lob or skipped clear shot');
        check(a.grenTime>now&&a.grenTime<now+2,'excessive retries or lost grenade')
      }
      for(const i of [0,1]){
        // A visible teammate at the landing point is outside the rifle lane.
        let [a,b]=setup(i);
        check(visible(eye(a),eye(me)),'invalid ally placement');
        bot(a);
        check(!grenades.length&&a.lethal===1&&a.shot===now,'threw into teammate');
        // Neither fire mode should hit a friendly who is also in the rifle lane.
        [a,b]=setup(i);me.p.set(0,0,1);bot(a);
        check(!grenades.length&&a.lethal===1&&a.shot<0,'unsafe fallback shot');
        me.p.set(2,0,10);now+=.3;bot(a);
        check(!grenades.length&&a.shot===now,'retried throw too early');
        // Restore the clear shot after the short retry interval.
        now+=1;b.dead=0;b.hp=C.hc;
        a.p.set(0,0,14);a.yaw=0;
        const release=eye(a);bot(a);
        const g=grenades[0];
        check(g&&g.i===i&&g.a===a&&!a.lethal&&a.grenTime===now+15,'lost safe throw');
        check(g.p.equals(release)&&g.v.distanceTo(V(0,9.45,-16/1.42))<1e-8&&
          g.end===now+grenadeFuses[i]&&a.ready===now+.46,'changed release or timing');
        [a]=setup(i,false);bot(a);
        check(grenades.length===1,'teammates blocked standard throw');
        // A smoke-screened ally must not influence an otherwise visible engagement.
        [a,b]=setup(i);smoke.push({p:V(1.4,1.62,5),r:.9});
        check(!visible(eye(a),eye(me))&&visible(eye(a),eye(b)),'invalid smoke placement');
        bot(a);check(grenades.length===1,'tracked ally through smoke');
        [a,b]=setup(i);smoke.push({p:V(0,1.62,5),r:2});
        bot(a);check(!grenades.length&&a.shot<0,'targeted hidden enemy')
      }
      for(const t of [0,1]){
        const [a]=setup(0);a.lethal=0;a.kit.t=t;bot(a);
        check(grenades[0]?.i===t+2&&!a.tactical,'changed tactical equipment')
      }
    });
    assert.deepEqual(errors,[]);
    console.log('Bot lobs, ceiling, wall, Hardcore allies, smoke, retry, release and tactical throws passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
