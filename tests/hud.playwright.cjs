const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{slot:2,mode:2,hc:false,allies:1,enemies:1});
      start();paused=false;now=34;me.p.set(0,0,16);me.yaw=0;me.pitch=-.065;
      me.bonus=3;me.streak=4;me.awards=[0,3];
      units[1].name='Hawkeye';units[1].p.set(3.7,0,43);units[2].name='Rooster';
      for(let j=0;j<6;j++)feed.push({a:units[2],b:units[1],weapon:'Lodestar',head:true,time:now});
      rally={goals:new Map([[units[1],V(2,0,25)]]),end:now+8,p:V(2,0,25)};
      announce('Enemy recon UAV');announce('Friendly supply drop');
      popup('+100  ELIMINATION');popup('+50  HEADSHOT');
    });
    for(const [width,height] of [[640,360],[640,480],[854,480],[900,520],[960,540],[1280,720],[640,360]]){
      await page.setViewportSize({width,height});
      const problems=await page.evaluate(()=>{
        resize();pov();camera.updateMatrixWorld();
        const original=ctx.fillText,bad=[];
        try{
          for(const yaw of [0,Math.PI-.3,-Math.PI+.3,-.125])for(const warned of [true,false]){
            me.yaw=yaw;pov();camera.updateMatrixWorld();
            relay.warned=warned;
            const boxes=[];
            ctx.fillText=function(text,x,y,limit){
              original.call(this,text,x,y,limit);
              if(!this.getTransform().isIdentity)return;
              const width=Math.min(this.measureText(text).width,limit);
              const left=x-width*(this.textAlign==='right'?1:this.textAlign==='center'?.5:0);
              const half=parseFloat(this.font.replace('bold ',''))*.41;
              for(const b of boxes){
                if(left<b.r&&left+width>b.l&&Math.abs(y-b.y)<half+b.half)
                  bad.push([text,b.text,Math.round(x),Math.round(y)]);
              }
              if(left<0||left+width>innerWidth||y-half<0||y+half>innerHeight)bad.push([text,'clipped']);
              boxes.push({text,l:left,r:left+width,y,half});
            };
            hudDraw();
            if(yaw===Math.PI-.3&&!boxes.some(b=>b.text==='Hawkeye'&&b.y>innerHeight*.33))
              bad.push(['teammate label','missing']);
            for(const item of ['RAMPART',100,'/ 300','FRIENDLY SUPPLY DROP','[6]  GUNSHIP','Rooster','TAKE  16m'])
              if(!boxes.some(b=>b.text===item))bad.push([item,'missing']);
          }
          me.yaw=0;pov();camera.updateMatrixWorld();
          relay.warned=true;
          launch(units[2],0,V(),now+.72);grenades[0].p.set(0,.2,14);
          const log=[];
          ctx.fillText=s=>log.push(String(s));
          hudDraw();
          if(!markerSpace.danger||markerSpace.danger.v<128)bad.push(['danger','score']);
          if(log.some(s=>s.startsWith('NEXT'))!==(innerHeight>=420))bad.push(['danger','preview']);
          for(const box of markerBoxes){
            const {u,v}=markerSpace.danger;
            if(Math.abs(box.x-u)<box.half+20&&Math.abs(box.y-20-v)<32)bad.push(['danger','objective']);
          }
          dynamic.remove(grenades.pop().o);
        }finally{ctx.fillText=original}
        return bad;
      });
      assert.deepEqual(problems,[],width+'×'+height+' '+JSON.stringify(problems));
    }
    assert.deepEqual(errors,[]);
    console.log('Crowded Relay HUD, compass, ammunition, feed, streaks and resize passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
