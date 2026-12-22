const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:400}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      window.reseed=()=>{n=42};
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:/Previous game mode/}).click();
    await page.reload();
    const results=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      check(opt.mode===3&&!opt.hc,'mode persistence');
      const setup=()=>{
        resetKeys();Object.assign(opt,{mode:3,hc:false,slot:0,weather:0,allies:2,enemies:2,volume:0});
        start();paused=false;now=5;dt=1/60;$('menu').hidden=$('board').hidden=true;
        me.p.set(0,0,20);me.yaw=0;
        for(const a of units.slice(1)){a.p.set(0,0,a.team?-40:40);a.safe=0}
        return units.slice(1)
      };
      let [blue,spare,red,enemy]=setup();
      red.p.set(0,0,12);
      const kill=(b,a)=>damage(b,a,200,'Test');
      kill(red,me);
      const f=pouches[0];
      check(f&&f.team===0&&f.o.visible&&!score[0]&&me.kills===1,'red drop or kill scored');
      const streak=me.streak,personal=me.score;
      me.p.copy(f.p).setY(3.3);collectAmmo();
      check(f.until,'wrong floor');
      me.p.copy(f.p);collectAmmo();collectAmmo();
      check(me.taken===1&&!me.saved&&score[0]===1&&me.score===personal+100&&me.streak===streak&&!f.until,'take with full reserves');
      me.p.set(0,0,20);blue.p.set(0,0,12);kill(blue,enemy);
      check(f.until&&f.team===1,'reused radio wrong team');
      me.p.copy(f.p);me.reserve[0]=0;collectAmmo();
      check(!score[1]&&me.saved===1&&me.taken===1&&!me.reserve[0]&&me.score===personal+125,'deny or duplicate');
      [blue,spare,red,enemy]=setup();
      blue.p.set(0,0,11);kill(blue,red);
      let radio=pouches[0];red.p.copy(radio.p);red.reserve[red.kit.w]=0;
      me.p.copy(radio.p).add(V(0,0,.9));collectAmmo();
      check(score[1]===1&&red.taken===1&&!me.saved&&red.reserve[red.kit.w]===mag(red,red.kit.w),'nearest player, red scoring or refill');
      me.p.set(-18.5,0,13);dropAmmo(enemy,0);radio.p.set(-18.5,0,14);collectAmmo();
      check(radio.until&&!score[0],'wall bypass');
      me.p.copy(radio.p);now=radio.until;collectAmmo();
      check(!radio.until&&!me.taken,'expired');
      [blue,spare,red,enemy]=setup();
      kill(enemy,enemy);kill(spare,blue);
      check(!pouches.length,'suicide or friendly drop');
      // One runner from each side, including an actual trip along the road.
      [blue,spare,red,enemy]=setup();
      me.p.set(0,0,42);blue.p.set(0,0,20);spare.p.set(1,0,23);
      red.p.set(0,0,10);enemy.p.set(0,0,-18);kill(red,me);
      salvageOrders();
      check(blue.radio===pouches[0]&&!spare.radio&&enemy.radio===blue.radio,'assignment');
      // Remove contact so the assigned runner can advance without a firefight.
      enemy.p.set(45,0,-45);
      for(let i=0;i<240&&!blue.taken;i++){now+=dt;pathBudget=1;bot(blue);collectAmmo()}
      check(blue.taken===1&&score[0]===1,'bot failed to reach drop');
      red.p.set(-40,0,-42);dropAmmo(red,0);
      check(!blue.radio&&!blue.path.length&&!enemy.radio,'recycled radio carried over its runners');
      now+=.5;salvageOrders();check(!blue.radio&&!enemy.radio,'stale order');
      // A drop next to the bridge rail used to send the collector underneath.
      for(const x of bridges)for(const sign of [-1,1]){
        [blue,spare,red,enemy]=setup();
        // The south-east opening of the west bridge is occupied by two crates.
        const end=x<0&&sign>0?-1:1;
        blue.p.set(x+sign*3.851,-2.4,end*3.565);
        red.p.set(x+sign*3.258,0,end*3.56);red.yaw=sign===1?-.085:pi+.085;
        for(const u of [blue,red])check(clear(u.p.x,u.p.y,u.p.z,u.h),'invalid start '+u.p.toArray());
        kill(red,me);units=[blue];
        const f=pouches[0],nodePos=pos(closest(f.p));
        check(ground(nodePos.x,nodePos.z)===0&&f.p.y===0,'target switched floors');
        for(let i=0;i<900&&!blue.taken;i++){
          now+=dt;pathBudget=1;salvageOrders();bot(blue);collectAmmo()
        }
        check(blue.taken===1,'missed deck radio '+[x,sign,blue.p.toArray()]);
      }
      [blue,spare,red,enemy]=setup();
      // Fill both team batches. The killcam must hide drops from the live world.
      [blue,spare,red,enemy]=setup();
      for(let i=0;i<30;i++){red.p.set(0,0,7+i*.1);dropAmmo(red,i%2);now+=.01}
      const count=()=>[...squads.values()].filter(b=>[0,1].some(t=>salvageModel(t).geometry===b.geometry)).reduce((n,b)=>n+b.count,0);
      loop(last);check(pouches.length===24&&count()===24,'radio batch limit');
      me.dead=now;replay={who:red,duration:1};prepareInstances();
      check(!count(),'current radio in replay');
      me.dead=0;replay=null;prepareInstances();check(count()===24,'lost drops after replay');
      for(let f of pouches){f.p.copy(me.p);f.team=0}
      score[0]=salvageLimit-1;collectAmmo();roundLogic();
      check(finished&&score[0]===salvageLimit&&me.taken===1&&opt.salvageBest===1,'overshoot, win or record');
      check($('board').innerText.toUpperCase().includes('RADIO TAKEN'),'report');
      opt.weather=4;profileView();
      check($('profileInfo').textContent.includes('Salvage'),'version warning');
      const data=profileData();
      check(data.version===4&&readProfile(data)?.salvageBest===1,'profile round trip');
      data.records.salvageBest=salvageLimit+1;check(!readProfile(data),'impossible total');
      delete data.records.salvageBest;data.version=3;
      check(!readProfile(data),'new mode in an older profile');
      data.settings.mode=0;check(readProfile(data)?.salvageBest===0,'legacy import');
      [blue,spare,red,enemy]=setup();
      check(!me.taken&&!me.saved&&!pouches.length,'rematch');
      now=ends;roundLogic();check(finished&&winner==='Draw'&&opt.salvageBest===1,'timed draw');
      opt.mode=0;start();loop(last);
      check(!count()&&!renderer.getContext().getError(),'stale radios or GL error');
      return {limit:salvageLimit,pool:pouchLimit}
    });
    assert.deepEqual(errors,[]);
    console.log('Salvage collection, denial, limits, AI, replay, results and profiles passed',results);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
