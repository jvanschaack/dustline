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
    await page.evaluate(()=>{requestCapture=()=>{};audioOn=()=>{};$('menu').hidden=true});
    const closing=()=>page.evaluate(()=>{now+=6;score[0]=7;score[1]=5;finish()});
    for(let mode of [0,1,2,3]){
      await page.evaluate(mode=>{
        Object.assign(opt,{mode,allies:9,enemies:10,hc:false,volume:0});
        start();paused=false
      },mode);
      await closing();
      for(let [width,height] of [[1280,720],[800,480],[640,360],[480,320],[360,520]]){
        await page.setViewportSize({width,height});
        assert.equal(await page.locator('#board button').count(),3);
        assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#board button')].every(b=>{
          let r=b.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1
        })),[mode,width,height].join(' '));
      }
      await page.setViewportSize({width:640,height:360});
      await page.keyboard.press('Tab');await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Start north');
      await page.keyboard.press('Enter');
      const verify=async sign=>assert.ok(await page.evaluate(sign=>
        playing&&!paused&&!finished&&round===1&&score.every(v=>v===0)&&openingSide===sign&&
        units.length===20&&units.every(a=>a.p.z*side(a.team)>=52&&Math.cos(a.yaw)*side(a.team)>.8)&&
        (opt.mode!==1||sites[0].z===sign*42&&sites[1].z===-sign*42)&&
        (opt.mode!==2||relay.name==='Bridge'),sign));
      await verify(-1);
      if(mode===0)assert.ok(await page.evaluate(()=>{
        for(let u of units){u.weapon=u.kit.w=0;u.ammo[0]=30}
        assignPost(0);assignPost(1);
        let posts=units.filter(a=>a.post);
        return posts.length===2&&posts.every(a=>a.post.point.z*side(a.team)>0)
      }));
      if(mode===1){
        assert.deepEqual(await page.evaluate(()=>{
          const sides=[];
          for(let i=0;i<5;i++){sides.push([side(0),Math.sign(me.p.z),Math.sign(sites[0].z)]);newRound()}
          return sides;
        }),[-1,-1,1,1,-1].map(s=>[s,s,s]))
      }else{
        assert.ok(await page.evaluate(()=>{me.deaths++;spawn(me);return me.p.z<=-52}))
      }
      await closing();await page.getByRole('button',{name:'Rematch'}).click();await verify(-1);
      await closing();await page.getByRole('button',{name:'Start south'}).click();await verify(1);
      await closing();await page.getByRole('button',{name:'Start north'}).click();await verify(-1);
      await closing();await page.getByRole('button',{name:'Lobby'}).click();
      await page.evaluate(()=>enterMatch());await verify(1)
    }
    assert.ok(await page.evaluate(()=>{
      start(false,-1);start(true);
      return drill&&openingSide===1&&!('openingSide' in profileData().settings)
    }));
    assert.deepEqual(errors,[]);
    console.log('Both ends, 20 players, five layouts, all match modes, respawns, Cyber sides, lobby and practice passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
