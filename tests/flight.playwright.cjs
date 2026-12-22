const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,allies:0,enemies:1,slot:3});
      start();now=5;phase='live';paused=false;
      const enemy=units[1],impacts=[];
      const explode=blast;
      blast=(p,...args)=>{impacts.push(p.clone());explode(p,...args)};
      for(const hz of [30,48,60,144]){
        newRound();now+=2;dt=1/hz;impacts.length=0;
        me.p.set(0,0,28);enemy.p.set(0,0,15);
        me.awards=[2];activate(me,2,enemy.p);
        const jets=aircraft.slice();
        check(jets.length===3&&jets.every(f=>!f.o.visible),'premature flight');
        check(jets.every(f=>f.o.children[0].geometry===airframes[2].children[0].geometry),'unshared jet');
        air();check(jets[0].o.visible&&!jets[1].o.visible,'staggered entry');
        for(let i=0;i<7*hz;i++){now+=dt;air()}
        check(impacts.length===3&&enemy.dead&&!me.streak,'flight did not hit target');
        for(let i=0;i<3;i++){
          const p=impacts[i];
          check(p.x===(i-1)*7&&p.z===15,'impact moved at '+hz+' Hz');
        }
        check(!bombs.length&&!aircraft.length&&jets.every(f=>!f.o.parent),'strike cleanup');
      }
      newRound();now+=2;dt=1/60;me.p.set(0,0,0);
      me.awards=[1,3];activate(me,1);activate(me,3);
      const [cargo,ship]=aircraft;
      check(cargo.rotor!==ship.rotor&&cargo.rotor.children[0].geometry===ship.rotor.children[0].geometry,'rotor sharing');
      for(let i=0;i<80;i++){
        now+=.25;air();
        const q=ship.o.quaternion,t=now-ship.start;
        const point=v=>v.applyQuaternion(q).add(ship.p);
        const nose=V(0,0,-1).applyQuaternion(q),up=V(0,1,0).applyQuaternion(q);
        check(nose.dot(V(-Math.sin(t*.29),0,Math.cos(t*.29)))>.999,'orbit heading');
        check(up.dot(V(-ship.p.x,0,-ship.p.z))>0,'outward bank');
        check(ship.rotor.rotation.y===t*23&&ship.tail.rotation.x===-t*57,'rotor timing');
        const fromSide=(y,z)=>gunshipHit(point(V(-15,y,z)),V(1,0,0).applyQuaternion(q),ship);
        check(fromSide(0,-2.9)<15&&fromSide(.6,5.2)<15&&fromSide(-.3,0)<13,'cockpit, tail or pod missed');
        check(fromSide(1.58,0)===Infinity&&fromSide(-.6,4)===Infinity,'empty sky took damage');
      }
      now+=dt;air();check(!ship.o.parent&&!cargo.o.parent&&!aircraft.length,'orbit cleanup');
      newRound();now+=2;enemy.awards=[3];activate(enemy,3);air();
      let f=aircraft[0];
      me.p.set(0,0,0);me.yaw=angle(me.p,f.p);me.pitch=Math.atan2(24-1.62,38);ads=1;
      fire(me);check(f.hp<620,'scoped shot through ship');
      loop(last);check(!renderer.getContext().getError(),'WebGL error');
    });
    assert.deepEqual(errors,[]);
    console.log('Three-plane impacts at four tick rates, shared rotors, orbit and scoped gunship hit passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
