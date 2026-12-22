// Optional long-form match simulation. Run with the browser test dependencies:
// node tests/salvage-balance.cjs [number of seed pairs] [players per team]
const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const count=Number(process.argv[2]??4),sizes=process.argv[3]?[Number(process.argv[3])]:[6,10];
  assert(Number.isSafeInteger(count)&&count>0);
  assert(sizes.every(n=>Number.isInteger(n)&&n>0&&n<=10));
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:800,height:450}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      window.randomSeed=12;
      Math.random=()=>((window.randomSeed=Math.imul(window.randomSeed,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const reset=newRound,startSeed=seed;
      // Keep every slot on bot controls. The HUD still needs a spectator.
      newRound=()=>{
        me={...me,id:-1,p:V(0,0,55),kit:defaults(0),h:1.8};
        reset()
      };
      window.match=([s,n,end])=>{
        Object.assign(opt,{mode:3,allies:n-1,enemies:n,diff:1,hc:false,weather:0,slot:0,volume:0,shadows:0});
        seed=startSeed;frame=0;window.randomSeed=s;
        start(false,end);paused=false;dt=1/45;
        const south=end===1?0:1;
        let split;
        while(!finished&&now<C.time+C.ready+1){
          tick();
          if(round===2&&!split)split=score.slice()
        }
        if(!finished||!split||units.includes(me)||units.length!==2*n)throw Error('incomplete match');
        for(let team of [0,1]){
          const takes=units.filter(a=>a.team===team).reduce((sum,a)=>sum+a.taken,0);
          if(score[team]!==takes||takes>salvageLimit)throw Error('radio count mismatch')
        }
        return [s,n,end===1?'blue':'red',split[south],split[1-south],score[south],score[1-south],now.toFixed(1)]
      }
    });
    console.log('seed,size,southTeam,halfSouth,halfNorth,finalSouth,finalNorth,seconds');
    const rows=[];
    for(let i=0;i<count;i++)for(const n of sizes)for(const end of [1,-1]){
      const row=await page.evaluate(args=>window.match(args),[162813+i*7591,n,end]);
      rows.push(row);
      console.log(row.join(','));
    }
    assert.deepEqual(errors,[]);
    for(const size of sizes){
      const games=rows.filter(r=>r[1]===size);
      const wins=games.filter(r=>r[5]>r[6]).length,draws=games.filter(r=>r[5]===r[6]).length;
      console.error(`${size}v${size} south starters won ${wins}/${games.length}, drew ${draws}`);
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
