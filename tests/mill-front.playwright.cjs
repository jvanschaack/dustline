const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const deltas=await page.evaluate(()=>{
      const signs=scenery.filter(s=>s.mesh.material===M.flour);
      if(signs.length!==1||signs[0].bounds.length!==4)throw Error('sign batch');
      const [sign]=signs,{width,height}=M.flour.map.image;
      if(width>1024||height>128)throw Error('sign texture budget');
      const [,x,z,w,d]=layout.find(([name])=>name==='mill');
      for(let i=0;i<4;i++){
        const face=new T.Mesh(sign.mesh.geometry,M.flour);
        sign.mesh.getMatrixAt(i,face.matrixWorld);
        const dx=[0,1,0,-1][i],dz=[1,0,-1,0][i];
        function see(offset,y){
          const o=V(x+dx*13+offset*dz,y,z+dz*13-offset*dx);
          return new T.Raycaster(o,V(-dx,0,-dz)).intersectObject(face,false)[0]?.uv
        }
        const left=see(-3,3.7),right=see(3,3.7);
        if(!left||!right||!(left.x<.2&&right.x>.8)||see(0,4.3)||see(0,3.15))
          throw Error('reversed or obstructing sign '+i)
      }

      // Paint a single wall and the same surface split like a window bay.
      // Its brick courses must stay fixed across the new mesh boundaries.
      const gl=renderer.getContext(),sample=new T.Scene();
      const cam=new T.OrthographicCamera(-2,2,1,-1,.1,20);
      const wall=new T.InstancedMesh(cube,M.brick,3);
      wall.frustumCulled=false;sample.add(wall,new T.AmbientLight(0xffffff,3));
      renderer.setViewport(0,0,320,160);
      const changed=[];
      for(let side of [false,true]){
        cam.position.set(side?8:0,1,side?0:8);cam.lookAt(0,1,0);
        const draw=parts=>{
          wall.count=parts.length;
          for(const [i,[u,y,w,h]] of parts.entries()){
            const mat=new T.Matrix4().makeScale(side?.28:w,h,side?w:.28);
            mat.setPosition(side?0:u,y,side?u:0);
            wall.setMatrixAt(i,mat)
          }
          wall.instanceMatrix.needsUpdate=true;
          renderer.clear();renderer.render(sample,cam);
          const bytes=new Uint8Array(320*160*4);
          gl.readPixels(0,0,320,160,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
          return bytes
        };
        const single=draw([[0,1,4,2]]),split=draw([[-1.5,1,1,2],[.5,.3,3,.6],[.5,1.3,3,1.4]]);
        let count=0,lo=255,hi=0;
        for(let i=0;i<single.length;i+=4){
          if(Math.abs(single[i]-split[i])>4)count++;
          lo=Math.min(lo,single[i]);hi=Math.max(hi,single[i])
        }
        if(hi-lo<18||count>100||gl.getError())throw Error('brick seams '+[side,count,lo,hi]);
        changed.push(count)
      }
      wall.dispose();renderer.setViewport(0,0,world.width,world.height);
      return changed
    });
    assert.deepEqual(errors,[]);
    console.log('Four readable mill signs, clear openings, shared art, split brick wall pixel deltas',deltas)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
