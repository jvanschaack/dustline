const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:800,height:450}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const metrics=await page.evaluate(()=>{
      const [,x,z,w,d]=layout.find(([kind])=>kind==='depot');
      const signs=scenery.filter(s=>s.mesh.material===M.freight);
      if(signs.length!==1||signs[0].bounds.length!==4)throw Error('freight band batch');
      const [{mesh:batch,source}]=signs;
      if(batch.castShadow||batch.geometry!==decking)throw Error('band geometry budget');
      const map=M.freight.map.image;
      if(map.width*map.height>1024*128)throw Error('depot paint budget');
      const walls=new Set();
      for(let i=0;i<4;i++){
        const face=new T.Mesh(batch.geometry,M.freight);
        face.matrixWorld.fromArray(source,i*16);
        const center=V().setFromMatrixPosition(face.matrixWorld);
        const normal=center.clone().sub(V(x,center.y,z)).normalize();
        walls.add([normal.x.toFixed(0),normal.z.toFixed(0)].join());
        const right=V(normal.z,0,-normal.x);
        const see=(u,y)=>{
          let at=V(x,y,z).addScaledVector(normal,14).addScaledVector(right,u);
          return new T.Raycaster(at,normal.clone().negate()).intersectObject(face,false)[0]?.uv
        };
        const half=Math.abs(normal.x)>.5?d/2:w/2;
        const left=see(-half+.25,3.7),rightEnd=see(half-.25,3.7);
        if(!left||!rightEnd||left.x>.1||rightEnd.x<.9||!(see(0,4)?.y>see(0,3.4)?.y))
          throw Error('missing, mirrored or inverted stencil '+i);
        if(see(0,3.16)||see(0,4.27)||see(half,3.7))throw Error('overlaps lamp, sill or trim '+i);
        const wall=trace(center.clone().addScaledVector(normal,.2),normal.clone().negate(),.4);
        if(wall.obj?.m!=='stucco'||wall.t<=.2||wall.t>=.214)
          throw Error('paint must sit on the original wall, below bullet marks '+i)
      }
      if(walls.size!==4)throw Error('missing a facade');
      return {faces:walls.size,width:map.width,height:map.height}
    });
    assert.deepEqual(errors,[]);
    console.log('Upright depot markings on four solid wall sections with clear lamps and windows',metrics)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
