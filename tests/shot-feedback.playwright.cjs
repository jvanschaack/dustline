const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      function setup(allies=0){
        Object.assign(opt,{mode:0,slot:0,hc:false,allies,enemies:1});
        start();paused=false;now=6;phase='live';dt=1/60;
        me.p.set(0,0,21);me.yaw=me.pitch=0;
        const enemy=units.at(-1);
        enemy.p.set(24,0,25);
        if(allies)units[1].p.set(-4,0,14);
        return enemy;
      }
      // Read the existing red arc at the projected direction on the actual HUD.
      function arcAt(bearing){
        const t=bearing-me.yaw;
        const x=Math.round(hud.width/2+92*Math.sin(t)),y=Math.round(hud.height/2-92*Math.cos(t));
        const [r,g,b,a]=ctx.getImageData(x,y,1,1).data;
        return r===255&&g===100&&b===88&&a===255;
      }
      function indirect(point,owner,label){
        const direction=angle(me.p,point);
        hudDraw();
        check(me.hp<100&&!me.dead&&arcAt(direction),label+' missing source arc');
        check(!me.memory&&!arcAt(angle(me.p,owner.p)),label+' leaked owner');
        point.set(14,0,28);owner.p.x=-39;
        me.yaw+=pi/2;hudDraw();
        check(arcAt(direction),label+' tracked a moving source');
        now+=2.61;hudDraw();check(!arcAt(direction),label+' expired arc');
      }
      let enemy=setup();
      launch(enemy,0,V(),now);
      const frag=grenades[0];frag.stuck=true;frag.p.set(-2.65,.34,18.1);
      const expected=100-blastDamage(frag.p,me,grenadeRadius);
      equipment();
      check(Math.abs(me.hp-expected)<1e-6,'frag damage changed');
      indirect(frag.p,enemy,'frag');
      enemy=setup();
      const bomb=mesh(dynamic,'steel',-3.5,.6,18,.1,.1,.1);
      bombs.push({o:bomb,speed:16,owner:enemy});air();
      check(!bombs.length,'bomb did not land');
      indirect(bomb.position,enemy,'airstrike');
      enemy=setup();
      enemy.p.set(-25,0,21);enemy.awards=[3];activate(enemy,3);air();
      check(me.hp===77,'gunship damage changed');
      indirect(aircraft[0].p,enemy,'gunship');

      setup();
      const own=V(2.65,.34,18.1);blast(own,me,grenadeRadius,'Sticky',me.deaths);hudDraw();
      check(arcAt(angle(me.p,own))&&!arcAt(0),'self blast indicated north');
      damage(me,null,1,'Fall');hudDraw();
      check(hurtAngle==null&&!arcAt(0)&&!arcAt(angle(me.p,own)),'fall invented or retained a direction');
      check(ctx.getImageData(5,5,1,1).data[3]>0,'lost damage vignette');
      enemy=setup();
      blast(eye(me).add(V(0,4,0)),enemy,grenadeRadius,'Frag');hudDraw();
      check(me.hp<100&&hurtAngle==null&&!arcAt(0),'overhead blast invented a direction');
      enemy.p.set(0,0,15);damage(me,enemy,10,W[0].name);hudDraw();
      check(arcAt(0)&&me.memory.equals(enemy.p),'front hit or direct report lost');
      me.safe=now+1;blast(V(3,1,21),enemy,grenadeRadius,'Frag');hudDraw();
      check(arcAt(0),'protected hit replaced prior arc');

      // Explosions grant credit without pointing the listener or the body at the owner.
      enemy=setup(1);
      enemy.shot=now;enemy.shotLine={weapon:0,from:eye(enemy),to:eye(me)};
      blast(V(-1,.54,20),enemy,grenadeRadius,'Sticky',enemy.deaths);
      check(me.dead&&me.fall===1&&!killcamActive()&&watch===me,'phantom replay or listener');
      check(replay.who===enemy&&replay.weapon==='Sticky'&&enemy.kills===1&&enemy.streak===1,'lost attribution');
      pov();check(watch===units[1],'missing allied spectator');
      for(const skip of [true,false]){
        enemy=setup(1);enemy.p.set(0,0,19);
        enemy.shot=now;enemy.shotLine={weapon:0,from:eye(enemy),to:eye(me)};
        damage(me,enemy,200,W[0].name);pov();
        check(killcamActive()&&watch===enemy,'direct replay broken');
        if(skip)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));
        else now+=replay.duration;
        tick();
        check(!killcamActive()&&watch===units[1],'audio retained attacker before next camera frame');
      }
    });
    assert.deepEqual(errors,[]);
    console.log('HUD hit bearings, anonymous blasts, fall, immunity, kill credit and replay listening passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
