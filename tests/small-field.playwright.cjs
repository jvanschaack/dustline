const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await p.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const sizes=[[320,300],[360,320],[390,844],[420,365],[480,360],[599,320],[600,320],[640,360]];
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      await p.waitForFunction(()=>hud.width===innerWidth&&hud.height===innerHeight,null,{polling:20});
      await p.evaluate(()=>{
        const w=hud.width,h=hud.height,x=w/2,y=h/2;
        const check=(ok,why)=>{if(!ok)throw Error([w,h,opt.mode]+': '+why)};
        // Measure actual transformed canvas text, including constrained labels.
        let labels=[],radar;
        const print=ctx.fillText,frame=ctx.strokeRect;
        ctx.fillText=function(value,u,v,max){
          const text=String(value),width=Math.min(max??w,ctx.measureText(text).width);
          const t=ctx.getTransform(),at=u+t.e-(ctx.textAlign==='center'?width/2:ctx.textAlign==='right'?width:0);
          labels.push({text,l:at,r:at+width,y:v+t.f});
          print.call(this,value,u,v,max)
        };
        ctx.strokeRect=function(u,v,width,height){
          if(width===height)radar={right:u+width,bottom:v+height};
          frame.call(this,u,v,width,height)
        };
        function draw(){
          labels=[];radar=null;hudDraw();
          check(radar&&radar.right<x,'missing radar');
          for(const b of labels){
            check(b.l>=-1&&b.r<=w+1,'clipped '+b.text);
            check(b.y>=radar.bottom+4||b.l>=radar.right,'map overlap '+b.text);
            check(b.l>=x+18||b.r<=x-18||Math.abs(b.y-y)>20,'reticle overlap '+b.text)
          }
        }
        const find=text=>labels.find(b=>b.text===text);
        try{
          for(let mode=0;mode<4;mode++){
            Object.assign(opt,{mode,hc:false,volume:0,allies:0,enemies:1,slot:0});
            start();paused=false;phase='live';now=10;ends=321;
            me.p.set(0,0,20);me.yaw=0;me.pitch=-.06;me.safe=me.ready=0;
            const enemy=units[1];enemy.p.set(23,0,55);feed.push({a:me,b:enemy,weapon:'Rift 30',time:now});
            if(emp){emp.p.set(0,0,3);emp.team=1;emp.planted=true;emp.end=now+9.5}
            if(relay){relay.p.set(0,0,1);relay.owner=1;relay.until=now+6;relay.warned=true}
            if(mode===3)for(let team of [0,1])pouches.push({team,p:V(team*2,0,13),until:now+10});
            pov();draw();
            check(find(mode===1?'0:10':'5:11')&&find('+ 100')&&find('30'),'missing timer, health or rounds');
            const objective=['TDM','DEFUSE','TAKE','TAKE'][mode];
            check(labels.some(b=>b.text.includes(objective)),'objective '+objective);
            if(relay)check(find('0:06')&&labels.some(b=>b.text.startsWith('NEXT')),'rotation');
            if(!mode){
              check(find('STAND').r<find('RIFT 30').l,'health meets ammo');
              check(labels.filter(b=>/^\[[345]\]/.test(b.text)).length===3,'missing streaks');
              if(w>=600)check(radar.right===103&&Math.abs(find('5:11').l+find('5:11').r-w)<1,'wide layout');
            }
            if(relay&&h<365&&w<600){
              enemy.p.set(0,0,17.6);enemy.safe=0;
              issueKit(enemy,{...enemy.kit,w:2,a:3});dropAmmo(enemy,me.team);
              const f=pouches[0];me.yaw=angle(me.p,f.p);me.pitch=Math.atan2(f.p.y+.3-eye(me).y,dist(me.p,f.p));
              me.ammo[0]=3;reload(me);pov();draw();
              const hint=labels.find(b=>b.text.startsWith('RELOAD '));
              const take=labels.find(b=>b.text.startsWith('TAKE'));
              check(take&&take.y<y&&find('Y').y>y,'lost point or pickup during reload');
              check(hint&&hint.y-find('Y').y>=28&&find('RIFT 30').y-hint.y>=31,'reload needs a separate row');
              me.reload=0;me.ammo[0]=30;me.yaw=0;me.pitch=-.06;f.until=now;enemy.p.set(23,0,55);pov()
            }
            if(w<600&&(mode===0||mode===2)){
              launch(enemy,0,V(),now+1.25);
              for(const dz of [-3,3]){
                grenades[0].p.set(0,.08,20+dz);draw();
                const d=markerSpace.danger;
                check(d&&Math.abs(d.v-y)>=36&&d.v+32<find('30').y-8,'hidden grenade');
              }
              if(!mode&&h<365){
                grenades.length=0;me.ammo[0]=4;reload(me);draw();
                const progress=labels.find(b=>b.text.startsWith('RELOAD '));
                check(progress&&find('RIFT 30').y-progress.y>=31,'ammo covered reload');
                launch(enemy,0,V(),now+1);grenades[0].p.set(0,.08,23);draw();
                check(Math.abs(markerSpace.danger.u-x)>=115,'rear warning overlaps reload');
              }
            }
          }
        }finally{ctx.fillText=print;ctx.strokeRect=frame}
      })
    }
    assert.deepEqual(errors,[]);
    console.log('Small field, four modes, score, objective, radar, ammo, reticle and front/rear warnings passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
