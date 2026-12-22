const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let n=59;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      opt.slot=5;opt.kits[5].q=2;save();
      for(let mode of [0,1,2,3])for(let hc of [true,false]){
        Object.assign(opt,{mode,hc});menu(1,5);
        const perk=document.querySelectorAll('#main select')[7];
        const name=perk.selectedOptions[0].textContent;
        const inactive=hc&&mode!==1;
        check(perk.selectedIndex===2&&name.startsWith('Medic')&&name.includes('inactive')===inactive&&
          name.includes('regen')===!hc&&name.includes('3s revive')===(mode===1),'Medic description: '+name);
        check(classPreview()[2].includes('inactive')===inactive,'incorrect class preview');
        check(JSON.parse(localStorage.getItem('dustline2')).kits[5].q===2,'mode switch removed perk');
      }
      function setup(q=2,hc=true){
        resetKeys();Object.assign(opt,{mode:1,hc,diff:1,volume:0,allies:2,enemies:1,slot:5});
        opt.kits[5].q=q;start(false,1);paused=false;phase='live';now=50;ends=180;dt=1/60;
        $('menu').hidden=true;emp.p.set(20,0,20);
        me.p.set(0,0,8);me.yaw=0;me.pitch=-.25;
        units[1].p.set(-.6,0,6.2);units[2].p.set(1,0,6);units.at(-1).p.set(50,0,-52);
        return units.slice(1);
      }
      const text=label,labels=[];
      label=(s,...rest)=>{labels.push(s);text(s,...rest)};
      function hudShows(title,sec){
        labels.length=0;loop(last);
        check(labels.includes(title)&&labels.includes(sec),'missing '+title+' '+sec);
      }
      for(let q of [0,2]){
        const [flint]=setup(q),duration=q===2?3:4;
        damage(flint,null,200,'Fall');keys.KeyF=true;interact(me);
        check(me.action?.time===duration,'wrong hold length');
        // Editing the class for next spawn must neither alter the hold nor grant a new perk.
        opt.kits[5].q=2-q;const start=now;
        now=start+1;interact(me);hudShows('Reviving Flint',q===2?'2.0s':'3.0s');
        now=start+duration-.01;interact(me);
        check(flint.down&&me.kit.q===q,'early completion or mid-life kit change');
        now=start+duration;interact(me);
        check(!flint.down&&flint.hp===30&&me.revives===1&&me.score===100,'wrong revive reward');
        check(matchTip().includes('3s'),'report omitted Medic');
      }
      // Only the Medic can finish this rescue. A nearer ordinary helper must not claim it.
      let [flint,echo]=setup(0);
      damage(me,null,200,'Fall');
      now=me.dead+C.bleed-3.5;planRescues();
      check(!canRescue(flint,me)&&echo.aid===me&&incomingRescue()===echo,'late approach');
      now+=.5;interact(echo,me);now+=1;planRescues();
      check(echo.aid===me&&rescuer(me)===echo,'lost in-progress hold');
      hudShows('Echo is reviving you','2.0s');
      now=me.dead+C.bleed-dt/2;tick();
      check(!me.down&&me.hp===30&&echo.revives===1&&watch===me,'bleed deadline tie');
      [flint,echo]=setup();
      damage(me,null,200,'Fall');now=me.dead+C.bleed-2.999;planRescues();
      check(!incomingRescue()&&!interaction(echo,me),'impossible late start');
      [flint,echo]=setup();
      damage(me,null,200,'Fall');ends=now+3;planRescues();
      check(!echo.aid&&!flint.aid,'round must still be live at completion');
      ends+=.5;now+=.01;planRescues();
      check(echo.aid===me&&!flint.aid,'missed possible round-end rescue');

      // Letting go cancels elapsed time. The next rescuer needs their own complete hold.
      [flint,echo]=setup();
      damage(echo,null,200,'Fall');keys.KeyF=true;interact(me);
      now+=2.8;keys.KeyF=false;interact(me);interact(flint,echo);
      check(!me.action&&flint.action?.time===4&&flint.action.start===now,'hold transferred across helpers');
      now+=3;interact(flint,echo);
      check(echo.down&&!interaction(me),'Medic stole an active hold');
      now+=1;interact(flint,echo);
      check(!echo.down&&flint.revives===1&&!me.revives&&matchTip().includes('3s'),'aborted revive');

      for(let hc of [true,false])for(let q of [0,2]){
        setup(q,hc);me.hp=10;me.lastHit=now;
        for(let i=0;i<180;i++)tick();
        check(hc||!q?me.hp===10:me.hp>26&&me.hp<31,'changed health regeneration');
      }
    });
    assert.deepEqual(errors,[]);
    console.log('Medic revive timing, eligibility, class and HUD checks passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
