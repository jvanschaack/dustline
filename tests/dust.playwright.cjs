const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:480}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:'Previous conditions, current Day'}).click();
    await page.getByRole('button',{name:'Previous conditions, current Creek fog'}).click();
    await page.getByRole('button',{name:'Previous conditions, current Rain'}).click();
    await page.reload();
    assert.equal(await page.getByRole('button',{name:'Next conditions, current Dust storm'}).count(),1);
    assert.equal(await page.evaluate(()=>$('main').scrollHeight>$('main').clientHeight),false);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      check(opt.weather===3&&dustField?.visible&&!dustNoise,'storm lobby');
      const field=dustField,uniforms=field.material.uniforms;
      Object.assign(opt,{mode:0,allies:0,enemies:1,reduceMotion:0,shadows:0,volume:45});
      start();paused=false;phase='live';$('menu').hidden=true;dt=1/60;
      const b=units[1];
      me.p.set(0,0,21);me.pitch=me.yaw=0;
      b.p.set(0,0,-14);b.yaw=pi;
      renderer.info.autoReset=false;
      now=1;loop(last);perceive(b);
      check(b.target===me&&visible(eye(b),eye(me)),'35 m contact during lull');
      const calm=scene.fog.density,previous=uniforms.travel.value;
      uav[1]=100;now=pi/.24;loop(last);perceive(b);
      check(!b.target&&!visible(eye(b),eye(me)),'UAV bypassed dust');
      check(scene.fog.density>calm&&uniforms.travel.value>previous&&windStrength.value>2,'gust strength');
      b.p.z=-2;perceive(b);check(b.target===me,'23 m duel lost');
      const frame=()=>{renderer.info.reset();loop(last);return renderer.info.render.calls};
      const storm=frame();dustField.visible=false;
      renderer.info.reset();renderer.clear();renderer.render(scene,camera);
      const clearCalls=renderer.info.render.calls;
      dustField.visible=true;renderer.info.reset();renderer.render(scene,camera);
      check(storm>0&&renderer.info.render.calls===clearCalls+1,'dust draw budget');
      // A distant silhouette should not emerge from fog when the player turns.
      // Conversely, the middle of the 122 m boundary must stay solid up close.
      const probe=new T.Scene(),view=new T.PerspectiveCamera(100,640/480,.1,150);
      probe.fog=scene.fog;
      const wall=new T.Mesh(cube,M.poly),gl=renderer.getContext();
      probe.add(wall);
      const sample=(width,range,yaw)=>{
        wall.scale.set(width,6,1);wall.position.z=-range-.5;
        view.rotation.y=yaw;view.updateMatrixWorld();
        renderer.clear();renderer.render(probe,view);
        const point=V(0,0,-range).project(view),pixel=new Uint8Array(4);
        gl.readPixels(Math.floor((1+point.x)*gl.drawingBufferWidth/2),gl.drawingBufferHeight/2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return pixel[0]
      };
      const near=sample(4,2.5,0),long=sample(122,2.5,0);
      const center=sample(4,33,0),edge=sample(4,33,pi*.30);
      check(center>near+80&&Math.abs(center-edge)<4,'storm edge leak '+[near,center,edge]);
      check(Math.abs(near-long)<4,'wall dissolved '+[near,long]);
      opt.reduceMotion=1;loop(last);check(uniforms.motion.value<.5,'motion setting ignored');
      for(const [type,x,z] of layout){
        check(sheltered(V(x,1.6,z))&&!sheltered(V(x,8,z)),'shelter '+type)
      }
      audioOn();loop(last);
      check(dustBed&&!dustBed.sheltered,'open air');
      me.p.set(19,0,-26);loop(last);check(dustBed.sheltered,'indoor sound');
      const t=uniforms.travel.value;menu();
      check(!dustBed,'wind left playing on blur');
      loop(last+100);loop(last+200);
      check(uniforms.travel.value===t,'paused gust moved');
      quit();
      for(let i of [4,5,0,1,2,3]){
        step('weather',1);loop(last);
        if(i===3)check(field===dustField&&field.visible,'reallocated dust');
        else check(!field.visible&&!atmosphere.dust.value&&scene.fog.density===skies[i].fog,'weather state leaked')
      }
      check(renderer.getContext().getError()===0,'GL error');
    });
    assert.deepEqual(errors,[]);
    console.log('Dust storm save, sight through gusts, single draw, shelter, pause and weather cleanup passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
