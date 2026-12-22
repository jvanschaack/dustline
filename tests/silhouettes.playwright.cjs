const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      Object.assign(opt,{mode:0,allies:9,enemies:10,hc:false,volume:0});
      start();phase='live';now=6;dt=1/60;paused=false;
      me.p.set(0,0,6);me.yaw=0;me.pitch=-.16;
      let stats=[];
      const body=a=>a.rifle.children[0].geometry;
      for(let a of [units[1],units[10]]){
        let profiles=[];
        for(let i=0;i<6;i++){
          const mate=units[a.id+1];
          for(let u of [a,mate]){
            u.kit.w=u.weapon=i;u.ammo[i]=4;u.reserve[i]=40;
            u.nextShot[i]=0;u.scoped=true;u.ready=0;u.reload=0;
            animateUnit(u)
          }
          let geo=body(a);geo.computeBoundingBox();
          profiles.push(Math.round(-geo.boundingBox.min.z*100));
          check(geo===body(mate)&&a.glint.visible===(i===3),'unshared gun or false glint');
          const frame=recordFrame();
          a.ammo[i]=0;reload(a);now+=a.reloadTime*.4;animateUnit(a);
          check(body(a)!==geo&&!a.glint.visible,'reload pose');
          check(a.fieldMag.visible===(i!==4),'magazine on pump');
          if(a.fieldMag.visible)
            check((a.fieldMag.geometry===fieldBox.children[0].geometry)===(i===2),'belt box');
          const loading=recordFrame(),open=body(a);
          equipWeapon(a,i===5?0:5);animateUnit(a);
          check(body(a)!==geo&&body(a)!==open,'no weapon change');
          animateUnit(a,frame.s[a.id],frame.t);
          check(body(a)===geo&&a.glint.visible===(i===3),'wrong recorded weapon');
          animateUnit(a,loading.s[a.id],loading.t);
          check(body(a)===open&&a.fieldMag.visible===(i!==4),'wrong recorded reload');
        }
        check(new Set(profiles).size===6,'silhouette lengths');
        check(profiles[5]<profiles[1]&&profiles[1]<profiles[0]&&profiles[3]===Math.max(...profiles),'reach');
        stats.push(profiles);
      }
      let poses=0,worst=0;
      const a=units[1];
      // Verify muzzle anchors against the transformed firing pose in open air.
      a.p.set(0,0,0);a.scoped=true;
      for(let i=0;i<6;i++)for(const pitch of [-.25,0,.52,.9])
        for(const h of [.52,1.2,1.8])for(const yaw of [0,.72,-1.65,3.1]){
          Object.assign(a,{h,pitch,yaw,shot:now,weapon:i,reload:0});
          a.kit.w=i;a.ammo[i]=2;
          animateUnit(a);a.body.updateMatrixWorld(true);
          const [length,bore]=fieldTips[i],tip=a.rifle.localToWorld(V(.133,bore,-length));
          const delta=tip.distanceTo(fieldOrigin(a,eye(a)));
          check(delta<1e-5,'flash drift '+[i,h,yaw,pitch,delta]);worst=Math.max(worst,delta);poses++
        }
      // Adjacent to the farmhouse wall, effects stop inside the room.
      const farm=buildings.find(b=>b.x===-21);
      a.p.set(farm.x+farm.w*.18,0,farm.z+farm.d/2-.7);
      Object.assign(a,{h:1.8,yaw:pi,pitch:0,weapon:3,shot:now});
      const stop=fieldOrigin(a,eye(a));
      check(stop.z<farm.z+farm.d/2-.14&&stop.z>a.p.z,'flash leaked through wall');
      let batches=[];
      for(let n=0;n<3;n++){
        for(let a of units.slice(1)){
          a.p.set(a.id%5-2,0,-Math.floor(a.id/5));
          const i=a.weapon=a.kit.w=a.id%6;
          a.ammo[i]=1;a.reserve[i]=40;a.reload=0;a.ready=0;a.nextShot[i]=0;
        }
        loop(last);
        let visible=[...squads.values()].filter(b=>b.visible);
        check(visible.length<=24,'excess draw calls '+visible.length);
        for(let a of units.slice(1)){a.ammo[a.weapon]=0;reload(a)}
        now+=.2;loop(last);
        batches.push(squads.size);
        check([...squads.values()].every(b=>b.count<=40&&b.instanceMatrix.array.every(Number.isFinite)),'invalid batch')
      }
      check(batches[0]===batches[2]&&!renderer.getContext().getError(),'mesh growth');
      return {stats,batches,poses,worst}
    });
    assert.deepEqual(errors,[]);
    console.log('Field weapons, silhouettes, reloads, replay, sidearms and full lobby batches passed',stats)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
