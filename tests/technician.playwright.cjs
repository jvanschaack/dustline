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
    const total=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      function setup(mode,tech){
        resetKeys();Object.assign(opt,{mode,allies:1,enemies:1,slot:0,volume:0,hc:mode===1});
        start();phase='live';now=5;dt=1/60;round=2;ends=200;
        const ally=units[1];me.kit.r=tech;ally.kit.r=1-tech;
        me.p.set(0,0,20);ally.p.set(1,0,20);
        const crate={p:V(.5,.55,20),o:group(dynamic)};
        packages.push(crate);
        return [ally,crate]
      }
      for(let mode of [0,1,2,3]){
        opt.mode=mode;opt.slot=5;opt.kits[5].r=1;menu(1,5);
        const perk=document.querySelectorAll('#main select')[8];
        const desc=perk.selectedOptions[0].textContent;
        check(perk.selectedIndex===1&&desc.includes('fast')&&desc.includes('crates')&&
          desc.includes('EMP')===(mode===1),'wrong perk description');
        check(classPreview()[2].includes('Technician'),'missing perk name')
      }
      let count=0;
      for(let mode of [0,1,2,3])for(let tech of [0,1])for(let bot of [false,true]){
        const [ally,crate]=setup(mode,tech),a=bot?ally:me;
        const delay=a.kit.r===1?1.92:3;
        a.reserve[5]=0;keys.KeyF=true;interact(a);
        check(a.action?.time===delay,'wrong time for opener');
        if(!bot){
          check(actionHint.includes(delay.toFixed(1)+'s'),'missing duration');
          opt.slot=tech?0:1;
          now+=.52;interact(me);
          check(actionHint.includes((delay-.52).toFixed(1)+'s'),'progress');
          keys.KeyF=false;interact(me);check(!a.action,'release did not cancel');
          keys.KeyF=true;interact(me);
        }
        now+=delay-.001;interact(a);
        check(!crate.taken&&!a.awards.length&&!a.reserve[5],'early capture');
        now+=.001;interact(a);
        check(crate.taken&&a.awards.length===1&&a.reserve[5]===reserveCap(a,5),'failed capture');
        interact(ally);interact(me);
        check(a.awards.length===1&&(!bot?!ally.awards.length:!me.awards.length),'repeated reward');
        count++
      }
      // Between the two deadlines only a Technician can finish this hold.
      for(let tech of [0,1]){
        const [ally,crate]=setup(3,tech);
        ends=now+2.4;
        check((salvageAmmoHint(me)==='Hold [F] at supplies')===!!tech,'crate hint');
        packages.length=0;me.awards=[1];ends=now+9.25;
        check(salvageAmmoHint(me).includes('Call supply drop')===!!tech,'incoming hint');
        // The bot has the opposite perk. Allow a quick hold before a
        // scoring run only if the radio can still be collected afterward.
        packages.push(crate);
        ally.radio={p:V(1,0,15),team:ally.team,until:now+3.05};
        check(radioFirst(ally,crate)===!!tech,'radio expiry estimate');
        ally.action={name:'Capture',target:crate,start:now-1,time:technicianTime(ally,3)};
        check(!radioFirst(ally,crate),'nearly complete hold ignored');
        score[ally.team]=salvageLimit-1;
        check(radioFirst(ally,crate),'winning radio ignored')
      }
      // Both key edges can arrive before the next simulation tick.
      const f=on=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'KeyF'}));
      for(let tech of [0,1])for(let name of ['Capture','Revive','Plant','Defuse','Take EMP']){
        const [ally,crate]=setup(1,tech);
        paused=false;
        if(name==='Revive'){ally.down=true;ally.dead=now}
        if(name==='Plant'){emp.carrier=me;me.p.copy(sites[1-me.team])}
        if(name==='Defuse')Object.assign(emp,{planted:true,team:1-me.team,end:now+10});
        if(name==='Take EMP'||name==='Defuse')emp.p.copy(me.p);
        f(true);interact(me);
        const first=me.action;
        check(first?.name===name,name+' did not start');
        now+=first.time-.01;f(false);f(true);now+=.02;interact(me);
        check(me.action?.name===name&&me.action.start===now&&!crate.taken,name+' kept progress across release');
        resetKeys();check(!me.action,name+' lingered across reset')
      }
      return count
    });
    assert.deepEqual(errors,[]);
    console.log('Technician and ordinary captures, cancellation, hints, radio priorities and single rewards passed',total)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
