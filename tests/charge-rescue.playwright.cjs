const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:480,height:300}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const result=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const press=init=>dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',...init}));
      const step=()=>{now+=dt;equipment()};
      const finish=()=>{while(grenades.length)step()};
      let ally,enemy,g;
      function aim(){
        const d=g.p.clone().sub(eye(me)).normalize();
        me.yaw=Math.atan2(d.x,-d.z);me.pitch=Math.asin(d.y)
      }
      function setup(hc=false,rate=60,stance=0,mode=0){
        resetKeys();Object.assign(opt,{mode,hc,allies:1,enemies:1,volume:0,shadows:0});
        start();now=8;ends=150;dt=1/rate;phase='live';paused=false;$('menu').hidden=true;
        [,ally,enemy]=units;
        for(let a of units)Object.assign(a,{safe:0,hp:hc?30:100,yaw:pi,pitch:0,h:1.8});
        ally.h=C.height[stance];ally.stance=stance;ally.p.set(0,0,-7);
        me.p.set(.6,0,-5.58);me.ready=0;
        enemy.p.set(0,0,7);enemy.yaw=0;enemy.kit.l=1;enemy.lethal=1;
        check(botGrenade(enemy,0,14),'lob refused');
        g=grenades[0];
        while(!g.host&&now<10)step();
        check(g.host===ally&&g.end-now>.75,'missed ally');
        aim()
      }
      function labels(){
        const text=[],draw=label;
        label=(s,...args)=>{text.push(String(s));draw(s,...args)};
        pov();camera.updateMatrixWorld();hudDraw();label=draw;
        return text.join('|')
      }
      const helped=()=>labels().includes('REMOVE CHARGE');
      let cases=0;
      for(const hc of [false,true])for(const rate of [30,60,144])for(const stance of [0,1,2]){
        setup(hc,rate,stance);
        for(let i=0;i<Math.round(.25*rate);i++)step();
        const end=g.end,life=g.life,point=g.p.clone(),text=labels();
        check(text.includes('REMOVE CHARGE')&&!text.includes('STUCK'),'missing prompt');
        check((/REMOVE CHARGE +[0-9.]+s/.test(text)&&!!markerSpace.danger)===!hc,'timer');
        if(hc)check(!markerSpace.danger&&!/REMOVE CHARGE +[0-9.]+s/.test(text),'hardcore warning');
        me.reload=now+1;me.aiming=true;me.safe=now+.1;
        press();
        check(!g.host&&g.shed&&!g.stuck&&g.p.equals(point)&&g.a===enemy&&g.life===life&&g.end===end,'transfer');
        check(!me.safe&&!me.reload&&!me.aiming&&me.ready>=now+.22&&!throwing&&!helped(),'hands or prompt');
        finish();check(!me.dead&&!ally.dead&&!enemy.kills&&!g.o.parent,'open lane '+[hc,rate,stance]);
        cases++
      }
      // A late shove or one aimed into the parapet must still pay the original thrower.
      for(const late of [false,true]){
        setup(true);
        if(!late){me.p.set(1.25,0,-6.34);aim()}
        for(let j=0;j<(late?32:14);j++)step();
        press();check(g.shed,'shove');finish();
        check(ally.dead&&me.dead&&enemy.kills===2,'neutralized live explosive');
        if(!late)check(g.stuck&&Math.abs(g.p.x+3.12)<.01,'went through parapet')
      }

      function denied(why){
        check(!helped(),why+' hint');press();check(g.host===ally&&!g.shed,why)
      }
      setup();
      me.yaw+=pi;denied('not looking');aim();
      me.p.z+=.4;aim();denied('out of reach');
      me.p.set(0,0,-8);aim();denied('through carrier');
      me.p.set(.6,0,-5.58);aim();
      smoke.push({p:g.p.clone(),r:1});denied('smoke');smoke.length=0;
      ally.deaths++;denied('old life');ally.deaths--;
      const last=enemy.p.clone();enemy.p.lerpVectors(me.p,ally.p,.5);denied('through another body');enemy.p.copy(last);
      const optic=me.kit.a;me.kit.a=1;opt.fov=60;ads=.86;me.pitch+=.29;
      denied('outside rising scope');ads=1;denied('masked by scope');
      aim();check(helped(),'center of scope');me.kit.a=optic;ads=0;opt.fov=82;
      me.blind=now+.8;denied('blind');me.blind=0;
      me.mantle={};denied('climbing');me.mantle=null;
      me.knife=now+.1;denied('knife');me.knife=0;
      keys.KeyF=true;denied('interact');keys.KeyF=false;
      mouse[0]=true;denied('firing');mouse[0]=false;
      me.kit.l=0;me.lethal=1;prime('KeyG');denied('cooking');throwing=null;
      ally.team=enemy.team;denied('opponent');ally.team=me.team;
      press({ctrlKey:true});press({repeat:true});check(g.host===ally,'shortcut or repeat');
      check(helped(),'prompt did not recover');
      const end=g.end;g.end=now;denied('expired');g.end=end;

      // Clear sight through a pane is not physical access. Breaking it opens the reach.
      const pane=panes.find(p=>Math.abs(p.p.x+12)<.1&&p.p.y>4&&Math.abs(p.p.z+25.53)<.05);
      const {x,z}=pane.p;
      me.p.set(x+.75,3.3,z);ally.p.set(x-.75,3.3,z);ally.yaw=pi/2;
      g.height=.72;g.offset=0;mountCharge(g);aim();
      check(visible(eye(me),g.p),'window fixture');denied('intact glass');
      breakPane(pane,V(-1,0,0));check(helped(),'broken glass');
      ally.p.z=me.p.z=-23.2;mountCharge(g);aim();
      check(!visible(eye(me),g.p),'wall fixture');denied('solid wall');

      // An existing F hold, personal charge or returnable frag keeps priority.
      setup(false,60,0,1);
      me.action={name:'Capture'};denied('existing hold');me.action=null;
      const attached=g;
      launch(enemy,0,V());const frag=grenades.at(-1);
      frag.bounced=frag.stuck=true;frag.p.copy(me.p).add(V(0,.08,-1));
      launch(enemy,1,V());const own=grenades.at(-1);
      Object.assign(own,{host:me,hostLife:me.deaths,stuck:true});own.p.copy(eye(me));
      check(labels().includes('RIP OFF')&&!helped(),'self priority');press();
      check(own.shed&&attached.host===ally&&!throwing,'stripped wrong charge');
      check(labels().includes('THROW BACK')&&!helped(),'frag priority');press();
      check(throwing?.frag===frag&&attached.host===ally,'picked wrong explosive');
      setup(false,60,0,2);
      ally.p.z-=.4;step();denied('moved out of reach');
      return cases
    });
    assert.deepEqual(errors,[]);
    console.log('Charge rescue, late and blocked releases, cover and action priority passed',result)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
