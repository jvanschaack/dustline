const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await p.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const report=await p.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      Object.assign(opt,{mode:0,allies:1,enemies:1,slot:0,hc:false,volume:0,weather:0});
      start();paused=false;phase='live';now=7;dt=1/60;
      const [,ally,foe]=units;
      for(const a of units){
        a.p.set(0,0,14);a.safe=a.pitch=a.yaw=a.ready=0;a.tactical=15
      }
      const origin=eye(me),at=origin.clone().add(V(0,0,-7));
      const exposure=yaw=>{me.yaw=yaw;return flashDuration(me,at)};
      let front=exposure(0),side=exposure(pi/2),back=exposure(pi);
      check(Math.abs(front-3.7*(1-7/19))<1e-6,'forward exposure');
      check(front>side&&side>back&&back>0&&back<1,'partial turn and back');
      foe.yaw=pi;check(flashDuration(foe,at)===back,'bot facing');
      check(flashDuration(me,origin)>3.69,'point blank');
      check(!flashDuration(me,origin.clone().add(V(0,0,-17))),'range');
      me.yaw=0;
      function flash(a=foe){
        launch(a,2,V(),now+.45);
        const g=grenades.at(-1);
        g.p.copy(at);g.stuck=true;
        return g
      }
      function cue(){
        let labels=[];
        const old=ctx.fillText;
        try{
          ctx.fillText=function(t,...args){labels.push(t);old.call(this,t,...args)};
          pov();camera.updateMatrixWorld();hudDraw()
        }finally{ctx.fillText=old}
        check(!labels.includes('TURN AWAY'),'steered toward a flying grenade');
        return labels.includes('FLASH')
      }
      const g=flash();check(cue(),'front cue');
      g.o.visible=false;check(!cue(),'hidden projectile');g.o.visible=true;
      g.end=now+1;check(!cue(),'early cue');g.end=now+.5;
      me.safe=now+1;check(!cue(),'safe cue');me.safe=0;
      me.yaw=pi;check(!cue(),'behind');me.yaw=0;
      g.a=ally;check(!cue(),'friendly cue');g.a=foe;
      opt.hc=true;check(!cue(),'Hardcore cue');opt.hc=false;
      me.blind=now+.1;check(!cue(),'blind cue');me.blind=0;
      smoke.push({p:V(0,1,10),r:1.8});check(!cue()&&!flashDuration(me,g.p),'smoke');smoke.length=0;
      me.p.set(-18.5,0,14);g.p.set(-18.5,1.62,12);
      check(!cue()&&!flashDuration(me,g.p),'wall');me.p.set(0,0,14);g.p.copy(at);
      me.kit.a=1;ads=1;check(cue(),'center of scope');
      g.p.x=5;check(!cue(),'behind scope mask');g.p.copy(at);ads=0;me.kit.a=0;
      launch(foe,0,V(),now+1);grenades.at(-1).p.copy(origin).add(V(0,0,-2));
      check(!cue()&&markerSpace.danger,'lethal warning priority');grenades.pop();
      me.yaw=pi;now=g.end;equipment();
      check(Math.abs(me.blind-now-back)<1e-6&&Math.abs(ally.blind-now-front)<1e-6,'use facing at detonation');
      const saved=me.blind;me.yaw=0;check(me.blind===saved,'late turn');
      flash(ally).end=now;equipment();check(me.blind===saved,'ordinary ally flash');
      opt.hc=true;opt.darkFlash=1;flash(ally).end=now;equipment();
      check(Math.abs(me.blind-now-front)<1e-6,'Hardcore duration');
      me.yaw=pi;flash(me).end=now;equipment();
      check(Math.abs(me.blind-now-front)<1e-6,'shortened existing effect');
      return {front,side,back}
    });
    assert.deepEqual(errors,[]);
    console.log('Flash exposure, cover, cues, opposing teams, scope and late turns passed',report)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
