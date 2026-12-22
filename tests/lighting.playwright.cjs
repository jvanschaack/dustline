// Optional browser regression. See DEVELOPMENT.md for the Playwright setup.
const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(pathToFileURL(join(__dirname, '..', 'Dustline.html')).href);
    const samples = await page.evaluate(() => {
      const original = renderer.render.bind(renderer);
      let calls = 0, previews = 0;
      renderer.render = (...args) => {
        if(args[0]===scene)calls++;
        else if(args[0]===showcase?.stage)previews++;
        else throw Error('Unexpected menu render');
        original(...args);
      };
      for (let i=1;i<=300;i++) loop(i*1000/60);
      if (calls||previews) throw Error('Static lobby redrew');
      for (const change of [() => step('weather',1), resize, () => menu(1)]) {
        change();
        loop(last+17);
        loop(last+17);
        if (calls!==1||previews!==Number(page===1)) throw Error('Unexpected lobby or armory refresh count');
        calls=previews=0;
      }
      renderer.render = original;
      const grass = scene.children.filter(o => o.material===M.weed||o.material===M.straw);
      const triangles = grass.reduce((n,o) => n+o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0);
      const tufts = grass.reduce((n,o) => n+o.count,0);
      if (!tufts || triangles!==3*tufts) throw Error('Expected three blades per tuft');
      const hardware=scenery.filter(b=>b.mesh.material===M.pump);
      const signs=scenery.filter(b=>b.mesh.material===M.sign);
      if(hardware.length!==1||hardware[0].bounds.length!==4||signs.length!==1||signs[0].bounds.length!==1)
        throw Error('Station pumps or signage split across draws');
      const labels=new T.Mesh(signs[0].mesh.geometry,M.sign),atlas=M.sign.map.image;
      if(labels.geometry.attributes.position.count!==168||atlas.width>1024||atlas.height>768)
        throw Error('Station sign geometry or atlas budget');
      // All four approaches see the same painted band, mirrored from the
      // centre panel to the corners. Leave the view beneath the eaves clear.
      for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const look=(d,h)=>new T.Raycaster(V(44+10*x+d*z,h,18+10*z-d*x),V(-x,0,-z))
          .intersectObject(labels,false)[0]?.uv;
        const end=x?6.4:8.4,left=look(-end,4.73),right=look(end,4.73);
        if(!look(0,4.73)||!left||!right||left.distanceTo(right)>.001||look(end,4.48)||look(-end,4.48))
          throw Error('Missing, reversed or overhanging fuel fascia at '+[x,z]);
      }
      for(const x of [39,49])for(const z of [15,23]){
        const p=V(x,1.5,z+1.5);
        const h=trace(p,dir(0),1.4);
        if(h.obj?.m!=='tin'||!h.obj.thin||Math.abs(h.t-1.125)>.001||
          clear(x,0,z,1.8)||!clear(x+(x<44?1:-1),0,z,1.8))
          throw Error('Changed pump cover or aisle at '+[x,z]);
      }
      const trucks=solids.filter(b=>b.thin&&(b.m==='truck'||b.m==='rust'));
      const bodies=scene.children.filter(o=>o.material===M.fleet);
      if(trucks.length!==8||bodies.reduce((n,o)=>n+o.instanceMatrix.count,0)!==8||new Set(bodies.map(o=>o.geometry)).size!==2)
        throw Error('Expected eight trucks sharing two models');
      for(const b of trucks){
        const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
        if(buildings.some(u=>Math.abs(u.x-x)<u.w/2+1.35&&Math.abs(u.z-z)<u.d/2+2.52))
          throw Error('Vehicle inside a building at '+[x,z]);
        for(const [u,v] of [[2,0],[-2,0],[0,-3],[0,3]])
          if(!clear(x+u,0,z+v,1.8))throw Error('Blocked approach to truck at '+[x,z]);
        if(trace(V(x,1.7,z+3),V(0,0,-1),6).obj?.m!=='slate')
          throw Error('Cab provides no cover at '+[x,z]);
      }
      start();
      paused = false;
      if(rotors.length!==2||rotors[0].children[0].geometry!==rotors[1].children[0].geometry)
        throw Error('Expected two mills sharing a wheel');
      const poses=()=>[windTime.value,...rotors.map(r=>r.rotation.z)];
      loop(last+17);
      const moving=poses();
      loop(last+60);
      const frozen=poses();
      if(moving.some((n,i)=>n===frozen[i])||windTime.value!==now)
        throw Error('Field motion stalled');
      paused=true;menuDirty=true;
      loop(last+300);loop(last+300);
      if(poses().some((n,i)=>n!==frozen[i]))throw Error('Paused field advanced');
      paused=false;
      let samples = 0;
      for (const weather of [1,2,0]) for (const shadows of [0,1]) {
        Object.assign(opt, {weather,shadows});
        lighting();
        for (const yaw of [-1.7,0,2.4]) {
          me.yaw = yaw;
          me.pitch = yaw*.25;
          loop(last+17);
          if(windStrength.value!==[1,.68,1.42][weather])throw Error('Stale wind after weather change');
          const old = now;
          loop(last);
          if (now !== old || !camera.matrixWorld.elements.every(Number.isFinite)
              || !Number.isFinite(me.speed) || !Number.isFinite(weaponBob))
            throw Error('Invalid repeated timestamp');
          for (const [local,world] of [[handSun,sun],[handSky,hemi]]) {
            const real = local.position.clone().transformDirection(camera.matrixWorld);
            if (real.dot(world.position.clone().normalize()) < .99999
                || world.intensity !== local.intensity || !world.color.equals(local.color))
              throw Error('Weapon lighting mismatch');
          }
          if (renderer.getContext().getError()) throw Error('WebGL error');
          samples++;
        }
      }
      return samples;
    });
    assert.deepEqual(errors, []);
    assert.equal(samples, 18);
    // Measure just the weapon pass after a complete draw, including the
    // visible magazine and hands. Changing sights must reuse the receiver.
    const weaponCalls=await page.evaluate(()=>{
      const counts=[];
      for(let i=0;i<6;i++){
        opt.slot=i===5?0:i;start(true);paused=false;now=5;
        if(i===5){swap(5);now++}
        const draw=()=>{
          pov();viewModel();renderer.clear();renderer.render(hands,handCam);
          const {calls,triangles}=renderer.info.render;
          if(!calls||calls>26||triangles<500)throw Error('Weapon '+i+' draws '+calls+' triangles '+triangles);
          return calls
        };
        counts.push(draw());
        const geometry=receivers[i].children[0].geometry;
        if(i!==5)me.kit.a=(me.kit.a+1)%5;
        makeGun();draw();
        if(!gun.children.some(o=>o.isGroup&&o.children[0]?.geometry===geometry))
          throw Error('Rebuilt receiver for '+i)
      }
      return counts
    });
    console.log('First-person draw calls',weaponCalls);
    const firing=await page.evaluate(()=>{
      for(const slot of [0,1,2,4]) {
        opt.slot=slot;
        start(true);ads=1;mouse[2]=true;tap=true;
        loop(last+17);
        const sight=gun.children.find(o=>o.material===(slot===0?M.dot:M.lamp));
        const center=sight.getWorldPosition(V()).project(handCam);
        if(Math.hypot(center.x,center.y)>1e-5)throw Error('Sight moved off aim during recoil');
        if(muzzle.visible!==(slot!==1))throw Error('Unexpected flash or suppressor state');
        if(pools.fire?.batch.visible||pools.smog?.batch.visible)throw Error('Duplicate flash');
        const brass=pools.brass.list.find(f=>f.o.visible).o;
        const p=brass.position.clone().project(camera);
        if(p.x<.15||brass.scale.x>=brass.scale.y)throw Error('Casing crosses optic or has invalid scale');
        swap(5);viewModel();
        if(muzzle.visible)throw Error('Pistol inherited flash');
        swap(me.kit.w);viewModel();
        if(muzzle.visible)throw Error('Flash carried across swaps');
      }
      const batch=pools.brass.batch;
      for(let i=0;i<200;i++)fx('brass',eye(me),V(),.58,i%2?.022:.059);
      flushEffects();
      const active=batch.count;
      now+=.6;effects();flushEffects();
      return [active,batch.count,pools.brass.batch===batch,renderer.getContext().getError()];
    });
    assert.deepEqual(firing,[56,0,true,0]);
    const uniforms=await page.evaluate(()=>{
      Object.assign(opt,{allies:9,enemies:10});
      const counts=[];
      for(let run=0;run<3;run++){
        start();me.p.set(0,0,8);me.yaw=0;
        for(const a of units.slice(1)){
          a.p.set(a.id%5-2,0,-Math.floor(a.id/5));
          a.kit.w=a.weapon=3;a.scoped=true;a.h=a.id%2?1.2:1.8;
        }
        loop(last);
        const batches=[...squads.values()].filter(b=>b.visible);
        for(const b of batches){
          if(b.count>b.instanceMatrix.count||!b.instanceMatrix.array.every(Number.isFinite))
            throw Error('Invalid uniform instance');
        }
        const glints=batches.find(b=>b.material===M.lamp).count;
        if(glints!==19||me.body.visible)throw Error('Player or glint visibility');
        units[1].weapon=5;loop(last);
        if(units[1].glint.visible)throw Error('Pistol inherited primary scope glint');
        counts.push([squads.size,renderer.info.memory.geometries]);
        me.yaw=Math.PI;loop(last);
        if([...squads.values()].some(b=>b.visible))throw Error('Offscreen soldier still submitted');
      }
      return counts;
    });
    assert.deepEqual(uniforms[0],uniforms[1]);
    assert.deepEqual(uniforms[0],uniforms[2]);
    assert.deepEqual(errors,[]);
    console.log('Idle redraw, grass, 18 lighting cases, firing effects, 20-player uniforms and culling passed');
  } finally {
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
