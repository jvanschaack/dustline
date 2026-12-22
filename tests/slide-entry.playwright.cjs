const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      HTMLCanvasElement.prototype.requestPointerLock=()=>{};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const result=await page.evaluate(()=>{
      Object.assign(opt,{mode:0,slot:0,allies:0,enemies:1,toggleAim:false,volume:0});
      start();paused=false;now=5;
      const key=(code,down=true)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      const press=code=>{key(code);key(code,false)};
      const button=(button,down=true)=>window.dispatchEvent(new MouseEvent(down?'mousedown':'mouseup',{button}));
      const step=n=>{for(let j=0;j<n;j++){now+=dt;control()}};
      const wait=seconds=>step(Math.round(seconds/dt));
      const check=(ok,why)=>{if(!ok)throw Error(why+' at '+1/dt+' Hz, '+W[me.weapon].name)};
      function sprint(hz=60,w=0,shift='ShiftLeft',tactical=false){
        resetKeys();dt=1/hz;
        spawn(me,{...opt.kits[0],w:w===5?0:w});
        me.p.set(0,0,23);me.yaw=me.pitch=0;
        if(w===5)swap(5);
        wait(.4);
        key('KeyW');
        if(tactical){press(shift);wait(.08)}
        key(shift);wait(.6);
        check(me.speed>C.speed&&me.run>now&&(me.tac>now)===tactical,'sprint setup');
      }
      function crouched(tag){check(me.slide<=now&&me.stance===1,tag)}
      const delta=[];
      for(const hz of [30,45,60,120]){
        const row=[hz];
        for(const w of [0,1,5])for(const crouch of ['KeyC','ControlLeft']){
          // Changing guns must not change the outcome of the same retreat.
          sprint(hz,w);
          const ready=me.run;
          check(Math.abs(ready-now-(w===1?.085:.16))<1e-6,'sprint recovery changed');
          key('ShiftLeft',false);wait(.1);press(crouch);
          crouched('walk after sprint '+crouch);
          const z=me.p.z;
          key('KeyW',false);key('KeyS');button(0);button(0,false);wait(.55);
          check(me.p.z>z+1,'forced forward despite braking');
          check(me.shot>=ready&&me.shot-ready<dt+.05,'shot timing');
          if(crouch==='KeyC')row.push(+(z-me.p.z).toFixed(2));

          const tactical=crouch==='ControlLeft';
          sprint(hz,w,tactical?'ShiftRight':'ShiftLeft',tactical);
          press(crouch);
          check(me.slide>now&&me.slideDir.z<-.99,'missing slide '+crouch);
          step(2);press('KeyZ');wait(.9);
          check(me.stance===2&&me.slide<=now,'lost prone exit');
        }
        delta.push(row);
      }
      // Input can change between simulation ticks, before velocity decays.
      for(const [tag,stop] of [
        ['walk',()=>key('ShiftLeft',false)],['coast',()=>key('KeyW',false)],
        ['brake',()=>key('KeyS')],['aim',()=>button(2)],['fire',()=>button(0)],
        ['toggle aim',()=>{opt.toggleAim=true;button(2);button(2,false)}]
      ]){
        sprint();stop();press('KeyC');crouched(tag);
      }
      opt.toggleAim=false;
      sprint();key('ShiftLeft',false);step(1);key('ShiftLeft');press('KeyC');
      crouched('repress before sprinting again');
      sprint();press('Escape');check(paused,'pause');enterMatch();
      key('KeyW');key('ShiftLeft');press('ControlLeft');crouched('resume');
      sprint();damage(me,null,200,'Fall');press('KeyC');
      check(me.dead&&!me.sprinting&&me.slide<=now,'death');
      spawn(me);press('KeyC');crouched('respawn');
      return delta;
    });
    assert.deepEqual(errors,[]);
    console.log('Slide entry, recovery, prone exit and interruptions passed. Forward metres after braking [Hz, Rift, Flicker, Skiff]',result);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
