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
    await page.evaluate(()=>{
      window.aimAtPouch=(distance=2)=>{
        const p=pouches[0].p;
        me.p.copy(p).add(V(0,0,distance));
        me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y+.3-eye(me).y,dist(me.p,p))
      };
      window.fall=(victim,w,a,rounds,killer=me)=>{
        issueKit(victim,{...victim.kit,w,a});victim.ammo[w]=rounds;
        victim.p.set(0,0,17);victim.safe=0;victim.yaw=0;victim.weapon=5;
        damage(victim,killer,200,'Test')
      };
      window.setupDrop=({mode=0,w=2,a=2,rounds=17,hostile=false,practice=false}={})=>{
        resetKeys();Object.assign(opt,{mode,hc:false,slot:5,allies:1,enemies:2,volume:0});
        Object.assign(opt.kits[5],{w:0,a:1,p:1,q:2,r:1,l:0,t:1,s:[3,1,2]});
        start();now=5;dt=1/60;phase='live';paused=false;$('menu').hidden=true;
        const enemy=units[2];
        if(hostile)fall(units[1],w,a,rounds,enemy);
        else fall(enemy,w,a,rounds);
        if(practice){
          // No drill enemies. Seed a real pouch to exercise the input guard.
          start(true);now=5;dropAmmo(enemy,me.team)
        }
        if(!pouches[0]?.until)throw Error('No test drop');
        aimAtPouch();me.safe=0;me.reserve[0]=23;me.ammo[5]=4;me.reserve[5]=9;
        me.awards=[3,1];me.bonus=0;me.streak=6;me.lethal=me.tactical=0
      };
      window.dropLabels=()=>{
        const draw=ctx.fillText,text=[];
        ctx.fillText=s=>text.push(String(s));
        try{hudDraw()}finally{ctx.fillText=draw}
        return text.join('|')
      };
      window.personalGear=()=>({
        perks:[me.kit.p,me.kit.q,me.kit.r],equipment:[me.kit.l,me.kit.t,me.lethal,me.tactical],
        pistol:[me.ammo[5],me.reserve[5]],streaks:[me.kit.s,me.streak,me.awards,me.bonus],
        profile:profileData()
      })
    });
    const setup=options=>page.evaluate(o=>setupDrop(o),options);
    const press=()=>page.keyboard.press('KeyY');
    const labels=()=>page.evaluate(()=>dropLabels());
    const state=()=>page.evaluate(()=>[me.weapon,me.kit.w,me.kit.a,me.ammo,me.reserve,pouches[0].until,pouches[0].o.visible]);
    async function denied(reason){
      const before=await state();
      assert.doesNotMatch(await labels(),/SWAP TO [^|]*\d+ RDS/i,reason+' prompt');
      await press();
      assert.deepEqual(await state(),before,reason)
    }

    // The enemy died with a pistol out. The pouch holds the primary as it was at death.
    await setup();
    await page.evaluate(()=>{issueKit(units[2],defaults(3));aimAtPouch(3)});
    await page.keyboard.press('Digit2');
    await page.evaluate(()=>{now+=.4});
    await page.keyboard.press('KeyR');
    assert.ok(await page.evaluate(()=>me.weapon===5&&me.reload>now));
    assert.match(await labels(),/RELOAD.*\bY\|SWAP TO RAMPART.*Suppressor.*17 RDS/i);
    const gear=await page.evaluate(()=>personalGear());
    await press();
    assert.deepEqual(await state(),[2,2,2,{2:17,5:4},{2:0,5:9},0,false]);
    assert.deepEqual(await page.evaluate(()=>personalGear()),gear);
    assert.ok(await page.evaluate(()=>!me.reload&&!me.reloadQueued&&weaponReadyAt(me)>=now+.30));
    assert.doesNotMatch(await labels(),/SWAP TO RAMPART/);
    await page.keyboard.press('Escape');
    assert.match(await page.locator('#foot').textContent(),/PRIMARY.*RAMPART.*NEXT.*CUSTOM 01/);
    await page.getByRole('button',{name:'Resume'}).click();
    assert.deepEqual(await state(),[2,2,2,{2:17,5:4},{2:0,5:9},0,false]);
    await page.evaluate(()=>{
      damage(me,units[3],200,'Test');now=me.dead+C.respawn;tick()
    });
    assert.ok(await page.evaluate(()=>!me.dead&&me.weapon===0&&me.kit.a===1&&me.ammo[0]===mag(me,0)));

    // A later walk-over uses the new primary's magazine size and leaves both guns loaded as-is.
    for(const full of [true,false]){
      await setup({w:1,a:3,rounds:11});
      await page.keyboard.press('Digit2');
      await page.evaluate(full=>{
        me.ammo[5]=full?mag(me,5):0;me.reserve[5]=full?reserveCap(me,5):0;now+=.4
      },full);
      const pistol=await page.evaluate(()=>personalGear().pistol);
      await press();
      assert.ok(await page.evaluate(()=>{
        if(me.weapon!==1||me.reserve[1]!==0)return false;
        fall(units[3],2,2,8);me.p.copy(pouches[0].p);collectAmmo();
        return me.ammo[1]===11&&me.reserve[1]===mag(me,1)&&!pouches[0].until
      }));
      assert.deepEqual(await page.evaluate(()=>personalGear().pistol),pistol)
    }

    // Same rifle, new magazine. An ally standing over the pouch gets no second payout.
    await setup({mode:2,w:0,a:3,rounds:42});
    await page.evaluate(()=>{
      me.aiming=true;ads=1;
      const ally=units[1];ally.p.copy(pouches[0].p);ally.reserve[ally.kit.w]=0
    });
    await press();
    assert.ok(await page.evaluate(()=>{
      collectAmmo();const ally=units[1];
      return !me.aiming&&!ads&&me.kit.a===3&&me.ammo[0]===42&&!me.reserve[0]&&
        weaponReadyAt(me)>=now+.30&&!ally.reserve[ally.kit.w]
    }));
    // Reuse the same pool slot. Holding Y must not automatically take a second weapon.
    await page.keyboard.down('KeyY');
    await page.evaluate(()=>{now+=.5;fall(units[3],3,1,3);aimAtPouch()});
    await page.keyboard.down('KeyY');await page.keyboard.up('KeyY');
    assert.match(await labels(),/SWAP TO LODESTAR.*3 RDS/);
    await press();
    assert.ok(await page.evaluate(()=>pouches.length===1&&me.weapon===3&&me.ammo[3]===3&&!me.reserve[3]));

    for(const bot of [false,true]){
      await setup();
      assert.match(await labels(),/SWAP TO RAMPART/);
      assert.ok(await page.evaluate(bot=>{
        const a=bot?units[1]:me,w=a.kit.w;
        a.p.copy(pouches[0].p);a.reserve[w]=0;collectAmmo();aimAtPouch();
        return a.reserve[w]===mag(a,w)&&!pouches[0].until
      },bot));
      await denied(bot?'ally beat the key press':'walking ammo pickup')
    }
    for(const [reason,options] of Object.entries({
      empty:{rounds:0},identical:{w:0,a:1},hostile:{hostile:true},cyber:{mode:1},salvage:{mode:3},drill:{practice:true}
    })){
      await setup(options);await denied(reason)
    }
    await setup({w:3,a:0,rounds:3});
    await page.evaluate(()=>issueKit(me,{...me.kit,w:3,a:1}));
    await denied('equivalent built-in scope');
    await setup();
    await page.evaluate(()=>{
      opt.fov=60;me.h=.52;ads=1;aimAtPouch(3);me.pitch+=9.9*pi/180;pov();
      if(!scopeVisible())throw Error('scope inactive')
    });
    await denied('outside the 4× sight');
    await page.evaluate(()=>{aimAtPouch(3);pov()});
    assert.match(await labels(),/SWAP TO RAMPART/);
    await setup();await page.evaluate(()=>aimAtPouch(3.01));await denied('too far');
    await page.evaluate(()=>{aimAtPouch();me.yaw+=pi});await denied('behind player');
    await page.evaluate(()=>{
      pouches[0].p.set(-18.5,0,15);aimAtPouch(-2);
      if(inReach(me,pouches[0].p))throw Error('wall fixture is clear')
    });
    await denied('behind wall');
    await page.evaluate(()=>{pouches[0].p.set(0,0,17);aimAtPouch();now=pouches[0].until});
    await denied('expired before cleanup');

    await setup();
    for(const key of ['Tab','KeyM','KeyF']){
      await page.keyboard.down(key);await denied(key);await page.keyboard.up(key)
    }
    await page.mouse.down();await denied('shooting');await page.mouse.up();
    await setup();await page.evaluate(()=>{me.lethal=1});await page.keyboard.down('KeyG');
    assert.ok(await page.evaluate(()=>!!throwing));await denied('throwing');await page.keyboard.up('KeyG');
    await setup();await page.evaluate(()=>{targeting=2});await denied('targeting');
    await setup();await page.evaluate(()=>{me.dead=now});await denied('dead');
    await setup();await page.evaluate(()=>{
      packages.push({p:me.p.clone()});interact(me);
      if(!actionHint.includes('CAPTURE'))throw Error('supply not in reach')
    });
    await denied('supply');
    await setup();await page.evaluate(()=>{
      launch(units[3],0,V(),now+1);
      const g=grenades[0];g.bounced=g.stuck=true;g.p.copy(me.p).add(V(0,.09,-1))
    });
    assert.match(await labels(),/THROW BACK/);await denied('returnable frag');
    assert.deepEqual(errors,[]);
    console.log('Primary pickups, inventory, respawn, pooled drops, competing ammo, sight and input priority passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
