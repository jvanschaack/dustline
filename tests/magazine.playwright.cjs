const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const samples=await page.evaluate(()=>{
      const gl=renderer.getContext(),check=(ok,why)=>{if(!ok)throw Error(why)};
      const pose=()=>[gun,magazine,...arms.children].flatMap(o=>[
        ...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]);
      const same=(a,b)=>a.every((x,j)=>Math.abs(x-b[j])<1e-7);
      // Compare actual pixels so a round hidden under the hand or off screen fails.
      function visibleRound(round){
        const p=round.getWorldPosition(V()).project(handCam),size=56;
        function patch(show){
          round.visible=show;renderer.clear();renderer.render(hands,handCam);
          const data=new Uint8Array(size*size*4);
          gl.readPixels((1+p.x)*world.width/2-size/2,(1+p.y)*world.height/2-size/2,
            size,size,gl.RGBA,gl.UNSIGNED_BYTE,data);
          return data;
        }
        const a=patch(false),b=patch(true);
        let pixels=0;
        for(let j=0;j<a.length;j+=4)if(b[j]>a[j]+30)pixels++;
        return pixels;
      }
      let samples=[];
      for(const i of [0,1,2,3,5])for(const partial of [false,true])for(const quick of [false,true]){
        opt.slot=i===5?0:i;opt.reduceMotion=0;start(true);paused=false;now=5;
        if(i===5){swap(5);now++}
        if(partial&&i!==5){me.kit.a=3;makeGun()}
        me.kit.q=quick?0:1;me.ammo[i]=+partial;
        pov();viewModel();
        const rest=pose(),round=magazine.children[1],stock=me.reserve[i],ray=look(me);
        reload(me,true);
        const deadline=me.reload,span=W[i].reload*(quick?.72:1)*(partial?.78:1);
        const sample=t=>{now=me.loadStart+span*t;viewModel()};
        sample(.29);
        check(round.visible===partial&&magazine.position.y<-.2,'wrong outgoing magazine '+i);
        sample(.405);
        check(magazine.getWorldPosition(V()).project(handCam).y< -1,'offscreen exchange '+i);
        sample(.59);
        check(round.visible&&magazine.position.y<-.2,'fresh magazine '+i);
        const fresh=pose(),roll=Math.abs(gun.rotation.z);
        if(!partial&&!quick)samples.push(visibleRound(round));
        opt.reduceMotion=1;sample(.59);
        if(!partial&&!quick)samples.push(visibleRound(round));
        check(Math.abs(gun.rotation.z)<roll&&ray.distanceTo(look(me))<1e-8,'motion or aim '+i);
        opt.reduceMotion=0;sample(.59);
        check(same(fresh,pose()),'pose drift on redraw '+i);
        sample(.8);
        check(!round.visible&&Math.abs(magazine.position.y)<1e-6,'not seated '+i);
        check(me.reload===deadline&&me.ammo[i]===+partial&&me.reserve[i]===stock,'early ammo '+i);
        now=deadline;refill(me);viewModel();
        check(same(rest,pose())&&me.ammo[i]===mag(me,i),'reload recovery '+i);
        me.ammo[i]--;reload(me,true);
        now=me.loadStart+me.reloadTime*.59;viewModel();cancelReload(me);viewModel();
        check(same(rest,pose())&&!round.visible,'interrupted pose '+i);
      }
      const shared=magazine.children[1].children[0].geometry;
      swap(me.kit.w);now++;viewModel();
      check(magazine.children[1].children[0].geometry===shared,'rebuilt cartridge');
      check(!gl.getError(),'WebGL error');
      return samples;
    });
    assert.deepEqual(errors,[]);
    assert.ok(samples.every(n=>n>25),'Occluded cartridges '+samples);
    console.log('Five magazine weapons, partial and empty, Quick Hands, reduced motion and interruption passed',samples);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
