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
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let n=42;window.draws=0;
      Math.random=()=>{window.draws++;return (n=Math.imul(n,1664525)+1013904223>>>0)/4294967296};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      Object.assign(opt,{mode:1,slot:0,hc:false,allies:0,enemies:1,shadows:0,reduceMotion:0});
      lighting();$('menu').hidden=true;
      let draws=0;
      remoteLevel.onBeforeRender=()=>draws++;
      function setup(defuse=false,tech=0){
        resetKeys();start();paused=false;phase='live';now=50;ends=150;dt=1/60;
        units[1].p.set(-50,0,30);me.kit.r=tech;
        Object.assign(emp,{planted:defuse,team:1,carrier:defuse?null:me,end:now+20});
        emp.p.copy(sites[defuse?0:1]);me.p.set(0,0,defuse?39.9:-39.9);
        me.yaw=defuse?pi:0;me.pitch=-.31;
        keys.KeyF=true;interact(me);viewModel();
        check(me.action?.name===(defuse?'Defuse':'Plant'),'failed to begin hold');
        return me.action;
      }
      function advance(n){
        for(let i=0;i<n;i++){now+=dt;control();interact(me);updateCase();viewModel()}
      }
      window.hold=(defuse,tech)=>{
        resize();
        const f=setup(defuse,tech),ready=me.ready,ammo=me.ammo[0],gunPos=gun.position.clone();
        check(f.time===(defuse?3:2)*(tech?.64:1),'hold duration');
        advance(Math.floor(f.time/dt*.6));
        const random=window.draws;
        for(let i=0;i<30;i++)viewModel();
        check(random===window.draws,'view model used combat randomness');
        draws=0;loop(last);
        check(draws===1&&empRemote.visible&&!arms.visible&&throwArm.visible,'missing remote');
        check(gun.position.equals(gunPos)&&me.ready===ready&&me.ammo[0]===ammo,'changed gun');
        check(remoteLevel.material===(defuse?M.azure:M.lamp),'wrong display');
        check(Math.abs(remoteLevel.scale.x/.09-(now-f.start)/f.time)<1e-6,'display out of sync');
        const shell=empRemote.children[0],attr=shell.geometry.attributes.position;
        for(let i=0;i<attr.count;i++){
          const p=V().fromBufferAttribute(attr,i).applyMatrix4(shell.matrixWorld).project(handCam);
          check(p.x>-.98&&p.x<-.29&&p.y>-.98&&p.y<.05,'remote blocking aim or offscreen');
          check(p.x*innerWidth/2< -104||Math.abs(-p.y*innerHeight/2-87)>5,'covered progress');
        }
        now=f.start+f.time-.001;interact(me);check(me.action===f,'early finish');
        now=f.start+f.time;interact(me);viewModel();
        check(!me.action&&!empRemote.visible&&arms.visible&&emp.planted!==defuse,'stale hold');
        check(defuse?me.defuses===1:me.plants===1,'score');
      };
      window.interruptions=()=>{
        for(const action of ['shoot','ADS','swap','melee','reload','throw','walk','release','damage']){
          const f=setup();advance(15);
          if(action==='shoot')tap=true;
          if(action==='ADS')mouse[2]=true;
          if(action==='swap')swap(5);
          if(action==='melee')melee();
          if(action==='reload'){me.ammo[0]--;reload(me,true)}
          if(action==='throw')window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG'}));
          if(action==='walk')keys.KeyW=true;
          if(action==='release')keys.KeyF=false;
          if(action==='damage')damage(me,units[1],10,'Rift');
          advance(1);
          check(!empRemote.visible&&arms.visible===(action!=='throw'),'overlap '+action);
          if(action==='throw')check(throwing&&heldGear[throwing.i].visible,'lost grenade');
          if(action==='shoot')check(me.shot===now&&muzzle.visible&&me.ammo[0]===29,'lost shot');
          check(action==='release'?!me.action:me.action===f,'changed F interaction '+action);
        }
        opt.reduceMotion=1;setup(true);advance(9);
        const pos=throwPalm.position.clone(),rot=throwPalm.quaternion.clone(),fill=remoteLevel.scale.x;
        advance(17);
        check(throwPalm.position.equals(pos)&&throwPalm.quaternion.equals(rot)&&remoteLevel.scale.x>fill,'reduced motion');
        draws=0;opt.mode=0;start();paused=false;loop(last);
        check(!draws&&arms.visible&&!throwArm.visible,'leaked into Team Deathmatch');
      };
    });
    for(const [width,height,defuse,tech] of [[960,540,false,0],[640,360,true,0],[640,540,false,1],[390,844,true,1]]){
      await page.setViewportSize({width,height});await page.evaluate(([a,b])=>hold(a,b),[defuse,tech]);
    }
    await page.evaluate(()=>interruptions());
    assert.deepEqual(errors,[]);
    console.log('EMP remote visibility, timing, interruptions, reduced motion and teardown passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
