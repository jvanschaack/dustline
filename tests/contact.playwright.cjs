const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=43;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      function setup(mode=0){
       resetKeys();
       Object.assign(opt,{mode,hc:false,weather:0,diff:1,slot:0,allies:2,enemies:1,toggleAim:false});
       start();now=5;phase='live';paused=false;$('menu').hidden=true;dt=1/60;
       let [,ally,far,enemy]=units;
       me.p.set(0,0,0);me.yaw=pi;me.pitch=0;
       ally.p.set(1.6,0,5);ally.yaw=0;ally.grenTime=999;ally.nextThink=0;
       far.p.set(0,0,-31);enemy.p.set(0,0,18);enemy.kit.p=1;enemy.kit.r=0;
       ads=1;mouse[2]=true;drift=kick=sway=0;
       return {ally,far,enemy}
      }
      window.fixture=setup;
      setup();
    });
    await page.keyboard.press('b');
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      let [,ally,far,enemy]=units;
      check(me.contact&&ally.contact===me.contact&&!far.contact,'nearby listeners');
      check(!me.score&&!ally.memory&&!ally.target&&!enemy.memory,'immediate targeting or credit');
      let last=me.contact;
      enemy.p.z=22;reportContact();
      check(last===me.contact&&last.p.z===18&&messages.length===1,'live tracking or spam');
      now+=3.01;reportContact();
      check(me.contact!==last&&me.contact.p.z===22,'fresh position');
      newRound();check(!me.contact&&!ally.contact,'round reset');

      // A nearby ally on an existing rally must turn before normal vision,
      // reaction time and aim permit a shot. The order itself must stay put.
      function attempt(call,hz){
        const {ally,enemy}=fixture();
        let post=ally.p.clone();
        rally={p:post,goals:new Map([[ally,post]]),end:now+14};
        if(call)reportContact();
        dt=1/hz;
        let acquired=0,ready;
        for(let i=0;i<hz*2;i++){
          now+=dt;bot(ally);
          if(!acquired&&!ally.target)check(ally.p.distanceTo(post)<.1,'moved off post before spotting');
          if(ally.target&&!acquired){acquired=now;ready=ally.react}
          if(ally.shot>0)break;
        }
        check(rally.goals.get(ally)===post,'left rally');
        if(!call)check(!acquired&&ally.shot<0,'silent flanker discovered without callout');
        else check(acquired>5.2&&ready>acquired&&ally.shot>=ready,'bypassed turn, vision or reaction time');
      }
      for(let hz of [30,60,144]){attempt(false,hz);attempt(true,hz)}
      ({ally,enemy}=fixture());
      reportContact();ally.awards=[2];enemy.p.set(50,0,50);
      smoke=[{p:eye(ally),r:5}];
      for(let i=0;i<180;i++){now+=dt;bot(ally)}
      check(!ally.memory&&!ally.target&&ally.shot<0&&ally.awards[0]===2,'blind strike or shot');
      smoke=[];

      for(let delay of [0,.1]){
        ({ally,enemy}=fixture());
        ally.yaw=angle(ally.p,enemy.p);ally.nextThink=now+delay;
        let post=ally.p.clone();
        rally={p:post,goals:new Map([[ally,post]]),end:now+14};
        reportContact();
        for(let i=0;i<20&&!ally.target;i++){now+=dt;bot(ally)}
        check(ally.target===enemy,'forward target not seen');
        damage(enemy,ally,150,'Rift 30');
        check(!me.assists,'no turn required');
      }
      function flank(mode=0){
        const {ally,enemy,far}=fixture(mode);
        const post=ally.p.clone();
        rally={p:post,goals:new Map([[ally,post]]),end:now+14};
        reportContact();
        for(let i=0;i<90&&!ally.target;i++){now+=dt;bot(ally)}
        check(ally.target===enemy&&now<me.contact.until,'no response to the call');
        return {ally,enemy,far}
      }
      for(let mode of [0,1,2]){
        ({ally,enemy}=flank(mode));
        if(mode===1)damage(enemy,me,1,'Rift 30');
        if(mode===2)opt.hc=true;
        damage(enemy,ally,150,'Rift 30');
        check(me.assists===1&&me.score===25&&!me.kills&&!me.streak&&
          pops[0]?.s==='+25  SPOT ASSIST'&&ally.kills===1,'spot credit');
        check(!enemy.reported&&me.contact?.until>now,'revive or call cooldown');
      }
      ({ally,enemy}=flank());
      now=me.contact.until;damage(enemy,ally,150,'Rift 30');
      check(!me.assists,'expired report');
      ({ally,enemy}=flank());
      damage(enemy,ally,150,'Gunship',false,false,null);
      check(!me.assists,'indirect attack');
      ({ally,enemy}=flank());
      damage(enemy,me,150,'Rift 30');
      check(!me.assists&&me.kills===1,'self assist');
      ({ally,enemy}=flank());
      damage(enemy,units[2],150,'Rift 30');
      check(!me.assists,'non-listener');
      ({ally,enemy}=fixture());
      ally.target=enemy;reportContact();damage(enemy,ally,150,'Rift 30');
      check(!me.assists,'already fighting');
      ({ally,enemy}=flank());
      now=me.contact.until;damage(enemy,me,1,'Rift 30');damage(enemy,ally,150,'Rift 30');
      check(me.assists===1&&pops[0]?.s==='+25  ASSIST','damage assist');

      // The field map shows one stationary location, never a live unit.
      const diamond=contactDiamond;
      let marks=[];
      contactDiamond=(x,z)=>marks.push([x,z]);
      for(let mode of [0,1,2]){
        ({ally,enemy}=fixture(mode));
        ally.action={name:'Revive'};reportContact();
        check(me.contact&&!ally.contact,'interrupted active interaction');
        enemy.p.z=21;marks=[];
        map(80,80,130);
        check(marks.length===1&&marks[0][1]===18,'marker followed target');
        opt.hc=true;map(80,80,130,true,true);
        opt.hc=false;now+=3;map(80,80,130);
        check(marks.length===1,'Hardcore or expired marker');
      }
      contactDiamond=diamond;

      ({ally,enemy}=fixture());
      function blocked(key,value){
        const old=me[key];me[key]=value;reportContact();me[key]=old;
        check(!me.contact,key)
      }
      blocked('blind',now+1);blocked('dead',now);blocked('action',{});blocked('reload',now+1);
      tab=true;reportContact();tab=false;
      targeting=2;reportContact();targeting=-1;
      phase='warm';reportContact();phase='live';
      ads=.5;reportContact();ads=1;
      mouse[2]=false;reportContact();mouse[2]=true;
      smoke=[{p:eye(me).lerp(eye(enemy),.5),r:2}];reportContact();smoke=[];
      ally.p.x=0;reportContact();
      check(!me.contact&&!messages.length,'blocked input, smoke or friendly occlusion');
      fixture();opt.toggleAim=true;mouse[2]=false;me.aiming=true;
    });
    await page.keyboard.down('m');
    await page.keyboard.press('b');
    await page.mouse.click(500,290,{button:'middle'});
    assert.deepEqual(await page.evaluate(()=>[fieldMapOpen(),!!me.contact]),[true,false]);
    await page.keyboard.up('m');
    await page.mouse.click(500,290,{button:'middle'});
    assert.equal(await page.evaluate(()=>!!me.contact),true);
    await page.setViewportSize({width:768,height:432});
    await page.evaluate(()=>{
      const {ally}=fixture(1);resize();reportContact();
      rally={p:ally.p.clone(),goals:new Map([[ally,ally.p.clone()]]),end:now+14};
      keys.KeyM=true;
      const paintLabel=label,rows=new Map();
      label=(s,x,y,...args)=>{rows.set(s,y);paintLabel(s,x,y,...args)};
      hudDraw();
      if(!rows.has('Last seen   3s')||!(rows.get('LIVE')-rows.get('Rally')>=18))
        throw Error('crowded Cyber legend');
      rows.clear();opt.hc=true;hudDraw();label=paintLabel;
      if(rows.has('Last seen   3s'))throw Error('Hardcore legend');
    });
    await page.evaluate(()=>{
      fixture();collider('brick',0,2,9,10,5,1);reportContact();
      if(me.contact)throw Error('through wall');
    });
    assert.deepEqual(errors,[]);
    console.log('Contact reports, range, snapshots, rally turns, vision, reaction, cover, maps and toggle aim passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
