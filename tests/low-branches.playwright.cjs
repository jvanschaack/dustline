const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const result=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{weather:0,mode:0,allies:0,enemies:1,shadows:1,volume:0});
      lighting();start();now=5;phase='live';paused=false;
      // Inspect the actual transformed triangles. A tilted crown's bounding
      // box can reach much lower than any of its vertices.
      const batches=scenery.filter(({mesh})=>[M.pine,M.olive,M.leaf].includes(mesh.material)&&
        [cone,ball].includes(mesh.geometry));
      check(batches.length===5&&batches.every(b=>b.mesh.castShadow),'foliage draws or shadows');
      const crowns=new Map(treeCrowns.map(t=>[t,[]])),point=V();
      let low=Infinity,high=0;
      const rocks=scenery.find(b=>b.mesh.material===M.rock&&b.mesh.geometry===ball);
      for(let {mesh,source} of [...batches,rocks])for(let i=0;i<source.length;i+=16){
        const matrix=new T.Matrix4().fromArray(source,i);
        point.setFromMatrixPosition(matrix);
        const tree=treeCrowns.find(t=>dist(point,t)<2);
        const position=mesh.geometry.attributes.position;
        for(let j=0;j<position.count;j++){
          point.fromBufferAttribute(position,j).applyMatrix4(matrix);
          if(tree){
            low=Math.min(low,point.y);high=Math.max(high,point.y)
          }else if(mesh===rocks.mesh)check(Math.abs(point.x)>59.5,'rock through wall');
          else check(point.y>bank(point.z)+3||Math.max(Math.abs(point.x),Math.abs(point.z))>59.5,'low branch through wall')
        }
        if(!tree)continue;
        const layer=new T.Mesh(mesh.geometry,mesh.material);
        layer.matrixWorld.copy(matrix);
        crowns.get(tree).push(layer)
      }
      check(crowns.size===26&&low>3.2&&high<15,'branch clearance or tree scale');
      const ray=new T.Raycaster(),canopy=[];
      for(let [tree,layers] of crowns){
        const {x,z,r}=tree,pine=layers[0]?.geometry===cone,k=r/(pine?1.8:3.5);
        check(layers.length===5,'missing crown at '+[x,z]);
        ray.set(V(x,0,z),V(0,1,0));ray.far=Math.max(5.25,4.6*k);
        check(ray.intersectObjects(layers,false).length,'floating crown at '+[x,z]);
        for(let h of [1.62,4.92])check(!visible(V(x-1,h,z),V(x+1,h,z)),'lost trunk cover');
        canopy.push(...layers)
      }
      function unobstructed(from,to){
        const direction=to.clone().sub(from);
        ray.far=direction.length();ray.set(from,direction.normalize());
        check(!ray.intersectObjects(canopy,false).length,'foliage in lane '+from.toArray()+' to '+to.toArray())
      }
      unobstructed(V(18,4.92,-33),V(-12,1.62,-40)); // Barn loft to the north field.
      unobstructed(V(-2,1.62,-17),V(-13,3,-24)); // Road to mill entrance.
      const enemy=units[1];
      for(let [from,to] of [
        [[5.906,0,18.522],[7.779,0,27.938]], // Pine by the depot barricade.
        [[19.062,0,45.221],[28.478,0,47.094]], // Short broadleaf.
        [[0,0,-16],[-14,3.3,-33]], // Upper mill.
        [[4,0,-48],[14,3.3,-33]] // Barn loft.
      ]){
        me.p.set(...from);enemy.p.set(...to);enemy.yaw=angle(enemy.p,me.p);
        enemy.target=null;perceive(enemy);
        check(enemy.target===me&&visible(eye(me),eye(enemy)),'sight fixture changed '+from);
        unobstructed(eye(me),eye(enemy));
        if(!to[1])unobstructed(eye(me),eye(enemy).add(V(0,1.2,0)))
      }
      return {trees:crowns.size,layers:canopy.length,batches:batches.length,low,high}
    });
    assert.deepEqual(errors,[]);
    console.log('Ground, jump and upper-floor lines, trunk cover and crown geometry passed',result)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
