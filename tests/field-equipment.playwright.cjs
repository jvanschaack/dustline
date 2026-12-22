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
    const result=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,weather:0,allies:0,enemies:1,shadows:0,volume:0});
      lighting();start();now=6;phase='live';paused=false;
      const a=units[1],types=[0,2,3];
      a.p.set(0,0,19);me.p.set(10,0,55);a.lethal=6;a.tactical=12;
      camera.position.set(0,1.62,21);camera.lookAt(0,1.62,19);
      const draw=()=>{
        prepareInstances();renderer.info.reset();renderer.clear();renderer.render(scene,camera);
        const {calls,triangles}=renderer.info.render;
        return {calls,triangles,...renderer.info.memory}
      };
      renderer.info.autoReset=false;
      draw();draw();const ref=draw();
      function volley(){for(const i of types)launch(a,i,V(0,2,-5),now+5)}
      volley();
      const one=draw(),first=grenades.slice();
      check(one.calls===ref.calls+3&&one.triangles-ref.triangles<=540,'projectile budget');
      check(new Set(first.map(g=>g.o.geometry)).size===3,'shared silhouette');
      first.forEach(({i,o,p})=>{
        const {geometry,material}=o,colors=geometry.getAttribute('color');
        check(p===o.position&&p.equals(eye(a))&&material===fieldGear&&colors,'launch mesh');
        check(!heldGear[i].visible&&geometry!==heldGear[i].children[0].geometry,'held mesh changed');
        const size=new T.Box3().setFromBufferAttribute(geometry.attributes.position).getSize(V());
        check(size.x>=.135&&size.x<=.175&&size.y>=.17&&size.y<=.215,'wrong scale');
        const palette=new Set();
        for(let j=0;j<colors.count;j++)palette.add(new T.Color().fromBufferAttribute(colors,j).getHex());
        check(palette.size>=4&&palette.has(i===0?0x68733c:i===2?0x35659d:0xe77831),'missing field markings');
      });
      for(let n=0;n<5;n++)volley();
      const many=draw();
      check(many.calls-ref.calls===18&&one.geometries===many.geometries&&one.textures===many.textures,'volley draws');
      check(grenades.every((g,i)=>g.o.geometry===first[i%3].o.geometry)&&!a.lethal&&!a.tactical,'reuse or inventory');

      // All three start at the same point. Different shapes must follow the
      // same sphere sweep through flight, rebounds and the final stop.
      const q=first[0].o.quaternion.clone();
      dt=1/120;
      for(let j=0;j<300;j++){
        now+=dt;
        for(const g of first)moveGrenade(g);
        check(first.every(g=>g.p.equals(first[0].p)&&g.v.equals(first[0].v)&&g.end===11),'path or fuse');
        if(j===20)check(q.angleTo(first[0].o.quaternion)>.1,'no tumble');
      }
      check(first.every(g=>g.bounced&&g.stuck&&Math.abs(g.p.y-grenadeSize)<.002),'ground contact');
      newRound();draw();
      check(!grenades.length&&first.every(g=>!g.o.parent)&&!renderer.getContext().getError(),'round cleanup');
      return {calls:many.calls-ref.calls,triangles:many.triangles-ref.triangles}
    });
    assert.deepEqual(errors,[]);
    console.log('Field equipment, markings, shared meshes, flight, rebounds and round cleanup passed',result)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
