const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:608}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let n=42;window.draws=0;
      Math.random=()=>{window.draws++;return (n=Math.imul(1664525,n)+1013904223>>>0)/4294967296};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:1,allies:1,enemies:1,slot:0,hc:false,volume:0,shadows:0,reduceMotion:0});
      $('menu').hidden=true;
      const pouch=aidPouch.children[0],verts=pouch.geometry.attributes.position;
      check(aidPouch.children.length===1&&verts.count<1800,'pouch draw budget');
      let drawn=0;pouch.onBeforeRender=()=>drawn++;
      function setup(){
        resetKeys();start();phase='live';paused=false;now=6;dt=1/60;ends=180;
        const ally=units[1];me.p.set(0,0,6);ally.p.set(.12,0,4.6);ally.safe=0;
        units[2].p.set(-50,0,42);emp.p.set(-22,-2.4,0);
        damage(ally,units[2],150,'Frag');now+=1.4;
        keys.KeyF=true;interact(me);viewModel();
        check(me.action?.name==='Revive'&&me.action.target===ally,'no rescue');
        return me.action;
      }
      window.hold=()=>{
        resize();const f=setup(),duration=f.time,ammo=me.ammo[0],ready=me.ready,gunPos=gun.position.clone();
        // Exercise the view with both lengths without changing the revive rules.
        let pos;
        for(const time of [3,4]){
          f.time=time;now=f.start+time/4;viewModel();
          if(pos)check(pos.equals(throwPalm.position),'hand timing ignores action length');
          pos=throwPalm.position.clone();
          now=f.start+time/2;viewModel();
          check(!pos.equals(throwPalm.position),'missing dressing motion');
          now=f.start+time-.04;viewModel();
          check(throwPalm.position.y<-.42,'did not lower hand at end');
        }
        f.time=duration;now=f.start+duration/4;
        const random=window.draws;
        for(let i=0;i<20;i++)viewModel();
        check(window.draws===random,'view used gameplay randomness');
        drawn=0;loop(last);
        check(drawn===1&&aidPouch.visible&&!empRemote.visible&&throwArm.visible&&!arms.visible,'missing pouch');
        check(ready===me.ready&&ammo===me.ammo[0]&&gunPos.equals(gun.position),'interfered with weapon');
        for(let i=0;i<verts.count;i++){
          const p=V().fromBufferAttribute(verts,i).applyMatrix4(pouch.matrixWorld).project(handCam);
          check(p.x>-.99&&p.x<-.27&&p.y>-.99&&p.y<0,'obscured aim or clipped');
          check(p.x*innerWidth/2<-136||Math.abs(-p.y*innerHeight/2-64)>22,'overlaps rescue indicator');
        }
        now=f.start+duration-.001;interact(me);check(me.action===f,'early revive');
        now=f.start+duration;interact(me);viewModel();
        check(!f.target.down&&me.revives===1&&!aidPouch.visible&&arms.visible,'completion');
      };
      window.interrupt=()=>{
        for(const key of ['release','shoot','aim','swap','reload','melee','grenade','damage','move','death']){
          const f=setup();now+=.3;viewModel();
          if(key==='release')keys.KeyF=false;
          if(key==='shoot')tap=true;
          if(key==='aim')mouse[2]=true;
          if(key==='swap')swap(5);
          if(key==='reload'){me.ammo[0]--;reload(me,true)}
          if(key==='melee')melee();
          if(key==='grenade'){keys.KeyG=true;prime('KeyG')}
          if(key==='damage'||key==='death')damage(me,units[2],key==='death'?150:5,'Rift');
          if(key==='move')keys.KeyW=true;
          now+=dt;if(!me.dead){control();interact(me)}viewModel();
          check(!aidPouch.visible&&!empRemote.visible,'stale pouch on '+key);
          check(key==='grenade'?heldGear[throwing.i].visible:arms.visible,'lost grip on '+key);
          if(key==='shoot')check(me.ammo[0]===29&&me.shot===now,'lost shot');
          if(key!=='release'&&key!=='death')check(me.action===f,'changed interaction on '+key);
        }
        // A release and a new hold can occur between two rendered frames.
        setup();now+=.5;viewModel();
        keys.KeyF=false;interact(me);keys.KeyF=true;interact(me);viewModel();
        check(throwPalm.position.y<-.47,'restart did not raise a fresh pouch');
        me.kit.a=1;makeGun();ads=1;drawn=0;loop(last);
        check(!drawn&&me.action?.name==='Revive','pouch inside scope');
        opt.reduceMotion=1;setup();now+=.3;viewModel();
        const pos=throwPalm.position.clone(),rot=throwPalm.quaternion.clone();
        now+=.55;viewModel();check(pos.equals(throwPalm.position)&&rot.equals(throwPalm.quaternion),'reduced motion');
        emp.p.copy(me.p);emp.planted=true;emp.end=now+15;emp.team=1;
        interact(me);viewModel();check(empRemote.visible&&!aidPouch.visible,'switch to defuse');
        emp.planted=false;emp.p.set(-22,-2.4,0);
        interact(me);viewModel();check(!empRemote.visible&&aidPouch.visible,'switch to rescue');
        newRound();viewModel();check(arms.visible&&!throwArm.visible&&!aidPouch.visible,'round reset');
        opt.mode=0;start();paused=false;drawn=0;loop(last);
        check(!drawn&&!aidPouch.visible&&arms.visible,'leaked into deathmatch');
      };
    });
    for(const [width,height] of [[1080,608],[640,360],[480,320],[390,844]]){
      await page.setViewportSize({width,height});await page.evaluate(()=>hold());
    }
    await page.evaluate(()=>interrupt());
    assert.deepEqual(errors,[]);
    console.log('Revive hand framing, timing, combat, EMP transitions and cleanup passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
