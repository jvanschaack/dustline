const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {window.requestAnimationFrame=()=>0;});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const results=await page.evaluate(() => {
      function check(ok, reason) { if (!ok) throw Error(reason); }
      Object.assign(opt,{mode:0,allies:1,enemies:1});
      function setup(hz=45, hc=false) {
        opt.hc=hc;
        start(); now=6; phase='live'; paused=false; dt=1/hz;
        arc.forEach(o=>o.visible=false);
      }
      function advance(n) {
        for(let j=0;j<n;j++){now+=dt; equipment();}
      }
      function points(batch){
        const matrix=new T.Matrix4();
        return Array.from({length:batch.visible?batch.count:0},(_,i)=>{
          batch.getMatrixAt(i,matrix);
          return V().setFromMatrixPosition(matrix);
        });
      }
      function toss(i,x,z,{yaw=Math.PI,pitch=0,cook}={}) {
        me.p.set(x,ground(x,z),z); me.pitch=pitch; me.yaw=yaw;
        if(i<2)me.kit.l=i;else me.kit.t=i-2;
        prime(i<2?'KeyG':'KeyQ');
        if(cook)throwing.end=now+cook;
        equipment();
        const [dots,bank]=arc.map(points);
        if(i===1)check(!bank.length,'sticky should not rebound');
        check(!panes.some(p=>p.broken),'preview broke a window');
        releaseGrenade(); equipment();
        const g=grenades[0];
        check(g.i===i && g.p.equals(eye(me)) && !g.o.visible,'release origin or camera obstruction');
        if(!cook)check(!grenadeThreat(),'fresh outgoing grenade warning');
        return {g,dots,tip:dots.at(-1),bank};
      }

      // A velocity tangent to the hit face retains 57% of its value. That
      // gives an independent flight time for every point after first contact.
      let checked=0,worst=0;
      function compareBank(hz,i,x,z,opts,axis,second=false){
        setup(hz);
        const {g,tip,bank}=toss(i,x,z,opts),initial=g.v[axis],origin=g.p[axis];
        const contact=now+(tip[axis]-origin)/initial;
        check(bank.length>0&&bank.length<=6,'missing or unbounded bank');
        for(const dot of bank){
          const t=contact+(dot[axis]-tip[axis])/(initial*.57);
          check(t>now&&t<=g.end+.0005,'dot outside fuse');
          while(now<t-1e-8){
            dt=Math.min(1/hz,t-now);now+=dt;moveGrenade(g);
          }
          const error=g.p.distanceTo(dot);
          check(g.bounced&&error<.015,'bank '+i+' at '+hz+' Hz missed by '+error);
          checked++;worst=Math.max(error,worst);
        }
        if(opts.cook)check(Math.abs(g.end-now)<.0005,'lost remainder of cooked fuse');
        if(second)check(Math.abs(bank.at(-1).y-.08)<.002,'continued past second hit');
      }
      for(const hz of [45,60,144,240]){
        compareBank(hz,0,-18.5,12,{yaw:2.54,pitch:.1,cook:.127},'x');
        compareBank(hz,2,0,8,{yaw:.93,pitch:-.32},'z',true);
        compareBank(hz,3,0,21,{yaw:0,pitch:-.25},'z',true);
      }
      // A live sticky can attach to a soldier. Its preview must not detect them.
      setup();
      units[2].safe=0;units[2].p.set(0,0,17);
      const hidden=toss(1,0,21,{yaw:0,pitch:-.25});
      check(hidden.tip.z<13,'preview detected a soldier');
      advance(14);check(hidden.g.host===units[2],'live charge missed soldier');
      tick();check(!arc.some(batch=>batch.visible),'guide survived release');

      // South farmhouse wall, window, door jamb, open door and ceiling.
      let reflected;
      for(const hz of [45,60,144,240]){
        setup(hz);
        const {g,tip}=toss(1,-18.5,12);
        advance(1);
        if(hz===240)check(!g.o.visible,'grenade obscures camera at high refresh');
        advance(Math.ceil(.12*hz));
        check(g.stuck && g.o.visible && Math.abs(g.p.z-13.28)<.002,'sticky floats at '+hz);
        check(g.p.distanceTo(tip)<.01,'guide misses sticky at '+hz);

        setup(hz);
        const frag=toss(0,-18.5,12,{yaw:2.54,pitch:.1}).g;
        advance(hz);
        check(frag.bounced && frag.v.x>0 && frag.v.z<0,'tangent reversed at '+hz);
        if(reflected)check(frag.p.distanceTo(reflected)<.005,'rebound drift at '+hz);
        reflected=frag.p.clone();
      }
      for(let i=0;i<4;i++){
        setup();
        const {g}=toss(i,-16.58,12.9);
        advance(5);
        check(panes.filter(p=>p.broken).length===1 && !g.bounced && g.p.z>14,'window throw '+i);
      }
      setup();
      const jamb=toss(1,-19.76,11.75);
      advance(6);
      check(jamb.g.stuck && jamb.tip.z<13.3 && jamb.g.p.distanceTo(jamb.tip)<.01,'clipped jamb');
      setup();
      const door=toss(1,-21,12);
      advance(45);
      check(door.g.stuck && door.g.p.z>29 && door.g.p.distanceTo(door.tip)<.02,'clear doorway');
      setup();
      const ceiling=toss(1,-18.5,14,{pitch:.9});
      advance(6);
      check(ceiling.g.stuck && ceiling.tip.y<3.03 && ceiling.g.p.distanceTo(ceiling.tip)<.01,'ceiling');

      setup();
      const creek=toss(1,-5,0,{yaw:Math.PI/2,pitch:-.27});
      advance(28);
      check(creek.g.stuck && creek.g.p.x>2 && creek.g.p.distanceTo(creek.tip)<.01,'under bridge');

      // A grazing throw can hit the lip and finish the same segment above the slope.
      // A slightly shallower throw should still clear the lip and reach the creek bed.
      for(const side of [-1,1])for(const hz of [45,60,120,240]){
        for(const [z,pitch,landing] of [[15,-.419,10.057],[18,-.264,10.043],[15,-.411,5.173]]){
          setup(hz);
          const {g,tip}=toss(1,21,side*z,{yaw:side<0?Math.PI:0,pitch});
          advance(Math.ceil(.65*hz));
          const trial='creek '+side*z+' pitch '+pitch+' at '+hz;
          check(g.stuck && Math.abs(g.p.z-side*landing)<.005,'wrong contact at '+trial);
          check(g.p.distanceTo(tip)<.001,'guide disagrees at '+trial);
        }
      }

      for(const [cook,count] of [[.126,2],[.007,0]]){
        setup();
        const {g,dots,tip,bank}=toss(0,-21,12,{cook});
        check(dots.length===count&&!bank.length,'guide beyond fuse');
        advance(Math.ceil(cook/dt));
        check(!grenades.includes(g) && Math.abs(g.p.z-(12+21*cook))<.001,'flight beyond fuse');
        if(tip)check(g.p.distanceTo(tip)<.001,'cooked guide diverged');
      }

      for(const hc of [false,true])for(const i of [0,1,2]){
        setup(60,hc);
        const ally=units[1],enemy=units[2];
        me.p.set(-18.5,0,12); ally.p.set(-18.7,0,12); enemy.p.set(-18.5,0,14);
        launch(me,i,V(),now);
        grenades[0].p.set(-18.5,1.5,13);
        equipment();
        const affected=a=>i===2?a.blind>now:!!a.dead;
        check(affected(me) && affected(ally)===hc,'self or team effect '+i+' hc='+hc);
        check(!affected(enemy) && enemy.hp===(hc?C.hc:C.hp),'through-wall effect '+i);
      }
      setup();
      const enemy=units[2];
      me.p.set(-21,0,12); enemy.p.set(-21,0,14);
      function flash() { launch(me,2,V(),now); equipment(); }
      enemy.safe=now+1; flash();
      check(!enemy.blind,'flash bypassed spawn protection');
      enemy.safe=0; flash();
      const end=enemy.blind;
      me.p.z=11; flash();
      check(end>now && enemy.blind===end,'weaker flash shortened stronger flash');
      return {checked,worst};
    });
    assert.deepEqual(errors,[]);
    console.log('Grenade flight, banks, contact, preview, glass, fuses, cover and team effects passed',results);
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
