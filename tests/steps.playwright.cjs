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
      window.requestAnimationFrame=()=>0;
      let seed=42;window.calls=0;
      Math.random=()=>{window.calls++;return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const levels=await page.evaluate(async()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      Object.assign(opt,{mode:0,allies:1,enemies:1,volume:45});
      start();paused=false;now=5;dt=1/60;
      const ally=units[1],enemy=units[2],calls=window.calls;
      ally.p.set(30,0,30);me.yaw=0;
      window.AudioContext=function(){return new OfflineAudioContext(2,22050,44100)};
      function init(){audio=null;audioOn()}
      async function render(play){
        init();play();
        const voices=stepVoices.size;
        const out=await audio.startRendering(),l=out.getChannelData(0),r=out.getChannelData(1);
        let left=0,right=0,high=0;
        for(let i=1;i<out.length;i++){
          left+=l[i]**2;right+=r[i]**2;high+=(l[i]-l[i-1])**2+(r[i]-r[i-1])**2;
        }
        return {voices,left,right,total:left+right,high:high/(left+right)};
      }
      function stride(a,x,y,z,speed=5,soft=false){
        a.p.set(x,y,z+speed*dt);a.move.set(0,0,-speed);a.grounded=true;a.vy=0;
        a.foot=0;a.kit.r=soft?0:1;a.noise=null;
        movement(a,dir(0),speed);
      }
      me.p.set(0,0,21);
      const shot=await render(()=>gunshot(0,me.p,false));
      const left=await render(()=>stride(enemy,-3,0,21));
      check(heardReport(me,enemy)===enemy.noise&&enemy.noise.until===now+.32,'bot hearing');
      const sprint=await render(()=>stride(enemy,-3,0,21,7));
      const soft=await render(()=>stride(enemy,-3,0,21,7,true));
      check(soft.total>0&&soft.total<sprint.total*.18&&!heardReport(me,enemy),'Soft step');
      const right=await render(()=>stride(ally,3,0,21));
      check(left.left>left.right*10&&right.right>right.left*10,'friend and enemy stereo');
      check(sprint.total>left.total*2&&sprint.total<shot.total*.02,'sprint mix');
      check(!(await render(()=>stride(enemy,24,0,21,7))).total,'distant footstep');
      // Both sides of the asphalt, the verge, and the solid bridge deck.
      for(const [x,z,kind] of [[3.99,21,'stone'],[4,21,'soil'],[-4.1,24,'soil'],[0,4,'stone']]){
        init();stride(enemy,x,0,z);
        check([...stepVoices.keys()][0]?.buffer===stepClip(kind),'step surface at '+[x,z]);
      }
      async function farm(x){
        me.p.set(x,0,13);return render(()=>stride(enemy,x,0,15));
      }
      const door=await farm(-21),wall=await farm(-18.5);
      check(wall.total>0&&wall.total<door.total*.2&&wall.high<door.high*.3,'farmhouse wall');
      me.p.set(-18.5,0,20);
      const upper=await render(()=>stride(enemy,-18.5,3.3,20));
      check(upper.total>0&&upper.total<door.total*.2,'upstairs cover');

      // A standing jump has no stride. Moving landings must not double-trigger.
      init();enemy.p.set(25,0,25);ally.p.set(33,0,25);
      const play=footstep,contacts=[];
      footstep=(a,kind,contact,p)=>{contacts.push(contact?kind+' '+contact:kind);play(a,kind,contact,p)};
      for(const hz of [45,60,240])for(const speed of [0,3]){
        stopCombatAudio();contacts.length=0;dt=1/hz;
        me.p.set(-21,0,22);me.move.set(0,0,0);me.foot=0;me.noise=null;me.kit.r=1;
        jump();
        for(let i=0;i<hz&&!me.grounded;i++){now+=dt;movement(me,dir(0),speed)}
        check(contacts.join(',')==='wood lift,wood land'&&stepVoices.size===2,'jump contacts '+hz);
        check(!!me.noise===!!speed,'landing changed bot hearing');
      }
      stopCombatAudio();contacts.length=0;
      const flight=stairs[0];me.p.copy(flight.foot);me.move.set(0,0,0);
      for(let i=0;i<2*240;i++){now+=dt;movement(me,dir(0),4)}
      check(Math.abs(me.p.y-3.3)<.01&&contacts.length>=3&&contacts.every(c=>c==='wood'),'stair landings '+[...me.p.toArray(),...contacts]);
      footstep=play;
      me.p.set(0,0,21);enemy.p.set(2,0,21);
      const muted=await render(()=>{
        opt.volume=0;footstep(me,'soil');opt.volume=45;
        paused=true;footstep(me,'soil');paused=false;
        me.dead=now;replay={duration:2};footstep(enemy,'soil');me.dead=0;replay=null;
      });
      check(!muted.total&&!muted.voices,'mute, pause, replay');
      init();
      for(let i=0;i<19;i++)footstep(enemy,'soil');
      footstep(me,'wood');
      check(stepVoices.size===8&&[...stepVoices.keys()].some(s=>s.buffer===stepClip('wood')),'local voice budget');
      check(window.calls===calls,'movement audio consumed gameplay RNG');
      const stopped=await render(()=>{footstep(me,'wood');menu()});
      check(!stopped.voices&&!stopped.total,'pause cleanup');
      const db=(a,b)=>Math.round(10*Math.log10(a.total/b.total));
      return {wallVsDoor:db(wall,door),softVsSprint:db(soft,sprint),sprintVsRifle:db(sprint,shot)};
    });
    assert.deepEqual(errors,[]);
    console.log('Footfalls, cover, jump, stairs, hearing and mix passed (dB)',levels);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
