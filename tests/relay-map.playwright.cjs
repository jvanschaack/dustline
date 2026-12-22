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
    const count=await page.evaluate(()=>{
      Object.assign(opt,{mode:2,volume:0});
      const print=ctx.fillText,box=ctx.fillRect;
      ctx.fillStyle='#101c22db';
      const landmark=ctx.fillStyle;
      let labels=[],boxes=[],n=0;
      ctx.fillText=function(s,...args){labels.push(s);return print.call(this,s,...args)};
      ctx.fillRect=function(u,v,w,h){
        if(ctx.fillStyle===landmark)boxes.push({u,v,w,h});
        return box.call(this,u,v,w,h)
      };
      for(let creek of [false,true]){
        creekRoute=creek;
        start();
        for(let i=0;i<relaySites.length;i++){
          if(i)moveRelay();
          const next=relaySites[(i+1)%relaySites.length][0].toUpperCase();
          for(let [w,h] of [[320,300],[640,360],[375,660],[620,438],[700,440],[1080,608],[1440,960]]){
            const {panel,s}=fieldLayout(w,h),k=s/120;
            for(let warn of [false,true]){
              relay.warned=warn;labels=[];boxes=[];
              fieldMap(w,h);
              const prefix=panel?'NEXT   ':'→ ';
              if(labels.includes(prefix+next)!==warn)throw Error('rotation timing '+next);
              if(boxes.length!==(k>2.8?8:4))throw Error('missing landmarks');
              for(let {u,v,w,h} of boxes){
                if(Math.max(-u,-v,u+w,v+h)>s/2)throw Error('label outside map');
                for(let p of warn?[relay.p,relay.next]:[relay.p]){
                  const dx=Math.max(0,u-p.x*k,p.x*k-u-w);
                  const dz=Math.max(0,v-p.z*k,p.z*k-v-h);
                  if(Math.hypot(dx,dz)<(relayRadius+.5)*k+2)throw Error('obscured ring at '+relay.name+' '+s);
                }
              }
              n++
            }
          }
        }
      }
      return n
    });
    assert.equal(count,126);
    assert.deepEqual(errors,[]);
    console.log('Relay site names, compact previews and clear rings passed',count);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
