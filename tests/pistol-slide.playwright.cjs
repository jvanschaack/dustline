const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const metrics=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{slot:0,shadows:0,reduceMotion:0,volume:0});
      start(true);paused=false;now=5;dt=1/60;swap(5);now++;
      const slide=bolt.children[0].geometry;
      // Find the two pale inserts in the baked slide by their vertex tint.
      const marks=[new T.Box3(),new T.Box3()];
      const {color,position}=slide.attributes;
      for(let j=0;j<position.count;j++)if(color.getX(j)>.55&&color.getY(j)>.55){
        const p=V().fromBufferAttribute(position,j);
        marks[+(p.x>0)].expandByPoint(p)
      }
      for(const mark of marks){
        const p=mark.getCenter(V());
        check(Math.abs(p.y-gun.bead.position.y)<.0001&&Math.abs(p.x)>.02,'rear sight alignment')
      }
      let poses=0;
      function pose(){
        const dir=look(me),ready=weaponReadyAt(me),ammo=me.ammo[5];
        pov();camera.updateMatrixWorld();viewModel();hands.updateMatrixWorld();
        check(ready===weaponReadyAt(me)&&ammo===me.ammo[5]&&dir.equals(look(me)),'changed handling');
        check(muzzle.position.distanceTo(V(0,.01,-.44))<1e-7,'muzzle moved with slide');
        if(ads===1){
          const aim=eye(me).addScaledVector(dir,8).project(camera);
          const dot=gun.bead.getWorldPosition(V()).project(handCam);
          check(Math.hypot((aim.x-dot.x)*480,(aim.y-dot.y)*270)<.14,'bead off aim');
          check(Math.abs(gun.bead.position.z-bolt.position.z+.256)<1e-6,'detached bead');
        }
        poses++;
        return bolt.position.z
      }
      me.ammo[5]=2;ads=1;
      check(pose()===0,'idle slide');
      renderer.clear();renderer.render(hands,handCam);
      const {calls,triangles}=renderer.info.render;
      check(calls>0&&calls<=15&&triangles<1400,'sidearm budget');
      fire(me);now+=.026;
      const peak=pose();
      check(peak>.06&&me.ammo[5]===1&&muzzle.visible,'first shot');
      opt.reduceMotion=1;
      check(pose()<peak,'reduced motion');
      opt.reduceMotion=0;
      now+=.04;
      const returning=pose();
      check(returning>0&&returning<peak&&!muzzle.visible,'return stroke');
      now=weaponReadyAt(me);
      check(pose()===0,'not closed for next shot');
      fire(me);now+=.24;
      check(me.ammo[5]===0&&pose()===peak,'empty lock');
      swap(me.kit.w);now++;viewModel();
      swap(5);now++;
      check(pose()===peak&&bolt.children[0].geometry===slide,'swap lost lock or rebuilt slide');

      // An interrupted reload must not close the slide. A tactical reload
      // must not lock it. Both reload speeds follow the magazine seating.
      reload(me,true);now+=me.reloadTime*.5;pose();cancelReload(me);
      check(pose()===peak&&magazine.position.y===0,'cancelled empty reload');
      for(const quick of [false,true])for(const partial of [false,true]){
        me.kit.q=quick?0:1;me.ammo[5]=+partial;
        reload(me,true);
        const deadline=me.reload;
        const at=t=>{now=me.loadStart+t*me.reloadTime;return pose()};
        check(at(.58)===(partial?0:peak)&&magazine.position.y<-.2,'exchange');
        const [body,round]=magazine.children;
        const lip=V(0,body.scale.y/2,0).applyQuaternion(body.quaternion).add(body.position);
        check(round.visible&&round.position.distanceTo(lip)<.021,'floating round');
        check(at(.78)===(partial?0:peak)&&Math.abs(magazine.position.y)<1e-6,'seat');
        check(at(.92)===0&&me.ammo[5]===+partial&&me.reload===deadline,'closing early');
        now=deadline;refill(me);
        check(pose()===0&&me.ammo[5]===12,'loaded')
      }
      return {calls,triangles,poses}
    });
    assert.deepEqual(errors,[]);
    console.log('Skiff sights, slide stroke, empty lock, swaps and reloads passed',metrics)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
