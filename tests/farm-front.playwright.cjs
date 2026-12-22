const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const metrics=await page.evaluate(()=>{
      const [,x,z,w,d]=layout.find(([kind])=>kind==='farm');
      const glass=panes.filter(({p})=>Math.abs(p.x-x)<=w/2&&Math.abs(p.z-z)<=d/2);
      const groups=scenery.filter(s=>s.mesh.material===M.shutter);
      if(groups.length!==1||groups[0].mesh.castShadow)throw Error('shutter batch');
      const [{mesh:batch,bounds,source}]=groups,{width,height}=M.shutter.map.image;
      if(width*height>128*192||batch.geometry!==decking)throw Error('shutter budget');
      if(glass.length!==38||bounds.length!==glass.length)throw Error('missing window pair');
      const faces=bounds.map((b,i)=>{
        if(glass.some(p=>p.box.intersectsBox(b)))throw Error('blocked glass '+i);
        const face=new T.Mesh(batch.geometry,M.shutter);
        face.matrixWorld.fromArray(source,i*16);
        return face
      });
      // Each half-pane should have a single upright leaf folded against the
      // siding on its own side, even at the off-centre stair entrance.
      const seen=new Set();
      for(const {p,size} of glass){
        const side=size.x<size.z,axis=side?'z':'x',mid=side?z:x;
        const normal=side?V(Math.sign(p.x-x),0,0):V(0,0,Math.sign(p.z-z));
        const at=p.clone(),offset=p[axis]-mid;
        const bay=Math.round(offset/((side?d:w)*.33))*(side?d:w)*.33;
        at[axis]+=Math.sign(offset-bay)*size[axis];
        const see=y=>new T.Raycaster(at.clone().addScaledVector(normal,1).add(V(0,y,0)),normal.clone().negate()).intersectObjects(faces,false)[0];
        const top=see(.5),bottom=see(-.5);
        if(!top||!bottom||top.object!==bottom.object||top.uv.y<.8||bottom.uv.y>.2||
           top.distance<.81||top.distance>.86||seen.has(top.object))throw Error('bad shutter '+p.toArray());
        seen.add(top.object)
      }
      // Across the jamb and a split at sill height every strip must have
      // eight horizontal courses at the same heights per 2.2 m tile.
      const wall=new T.InstancedMesh(cube,M.white,3),sample=new T.Scene();
      for(const [i,u,y,h] of [[0,-.55,1.1,2.2],[1,.55,.45,.9],[2,.55,1.55,1.3]]){
        wall.setMatrixAt(i,new T.Matrix4().makeScale(1.1,h,.28).setPosition(u,y,0))
      }
      sample.add(wall,new T.AmbientLight(0xffffff,2));
      const cam=new T.OrthographicCamera(-1.1,1.1,1.1,-1.1,.1,10);
      cam.position.set(0,1.1,4);
      const gl=renderer.getContext(),pixels=new Uint8Array(256*256*4);
      renderer.setViewport(0,0,256,256);
      renderer.clear();renderer.render(sample,cam);
      gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      if(gl.getError())throw Error('wall render');
      for(const x of [12,142]){
        const rows=Array.from({length:256},(_,y)=>{
          let sum=0;
          for(let i=x;i<x+100;i++)sum+=pixels[(y*256+i)*4+1];
          return sum/100
        });
        for(let j=0;j<256;j+=32){
          if(rows[j+2]-rows[j+30]<30)throw Error('misaligned course '+[x,j]);
        }
      }
      wall.dispose();
      return {shutters:seen.size,width,height}
    });
    assert.deepEqual(errors,[]);
    console.log('Farmhouse clapboard alignment, outward shutters and clear panes passed',metrics)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
