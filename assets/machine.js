import * as THREE from './three.module.min.js';
export async function createTwin(canvas,{reduced=false,activeSensor='bearing',context}={}){
  const stage=canvas.parentElement;
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(37,1,.1,100);
  const key=new THREE.DirectionalLight(0xe8f8ff,3.2);key.position.set(3,6,7);scene.add(key);
  scene.add(new THREE.HemisphereLight(0xc3ecff,0x263b4b,2.6));
  const rim=new THREE.PointLight(0x00bde0,75,14,2);rim.position.set(-4,3,-3);scene.add(rim);
  const side=new THREE.DirectionalLight(0x65d3e6,1.7);side.position.set(-4,1,2);scene.add(side);
  let root;
   const steel=new THREE.MeshStandardMaterial({color:0x526e80,metalness:.84,roughness:.29});
   const darkSteel=new THREE.MeshStandardMaterial({color:0x172e40,metalness:.88,roughness:.33});
   const edgeSteel=new THREE.MeshStandardMaterial({color:0x9bb4c1,metalness:.9,roughness:.25});
   const black=new THREE.MeshStandardMaterial({color:0x0a1a28,metalness:.8,roughness:.38});
   const cyanMat=new THREE.MeshStandardMaterial({color:0x00a6c7,emissive:0x00657c,emissiveIntensity:1.3,metalness:.5,roughness:.24});
   const glowMat=new THREE.MeshBasicMaterial({color:0x65e4f5});
   root=new THREE.Group();scene.add(root);
   function mesh(geo,mat,x,y,z,group){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;(group||root).add(m);return m}
   function box(w,h,d,mat,x,y,z,g){return mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,g)}
   function cyl(r1,r2,len,mat,x,y,z,rot=0,g){const m=mesh(new THREE.CylinderGeometry(r1,r2,len,44,1,false),mat,x,y,z,g);m.rotation.z=Math.PI/2+rot;return m}
   function torus(r,t,mat,x,y,z,rot=0,g){const m=mesh(new THREE.TorusGeometry(r,t,12,72),mat,x,y,z,g);m.rotation.y=Math.PI/2+rot;return m}
   // Heavy machine skid and vibration-isolated feet.
   box(5.1,.24,2.45,darkSteel,0,-1.18,0);
   box(4.5,.07,2.05,edgeSteel,0,-1.04,0);
   for(let x of [-1.85,1.85])for(let z of [-.82,.82]){box(.48,.2,.38,black,x,-.88,z);cyl(.11,.11,.08,edgeSteel,x,-.75,z,Math.PI/2)}
   // Motor body, cooling fins and end bells.
   cyl(.88,.88,2.25,steel,.35,.02,0);
   for(let i=0;i<32;i++){
     const a=i*Math.PI*2/32;
     const fin=box(2.12,.14,.045,steel,.35,.02+Math.cos(a)*.9,Math.sin(a)*.9);
     fin.rotation.x=a;
   }
   cyl(.98,.98,.18,darkSteel,-.82,.02,0);
   cyl(.98,.98,.18,darkSteel,1.5,.02,0);
   cyl(.76,.76,.2,edgeSteel,-.95,.02,0);
   cyl(.8,.8,.16,steel,1.62,.02,0);
   // Rear fan cowl and radial ventilation.
   cyl(.68,.68,.34,darkSteel,1.92,.02,0);
   torus(.67,.055,edgeSteel,2.1,.02,0);
   for(let a=0;a<24;a++){const ang=a*Math.PI*2/24;const rib=box(.38,.045,.055,black,2.12,.02+Math.cos(ang)*.39,Math.sin(ang)*.39);rib.rotation.x=ang}
   // Front drive shaft, coupling guard and pump assembly.
   cyl(.19,.19,.72,edgeSteel,-1.45,.02,0);
   torus(.39,.055,edgeSteel,-1.72,.02,0);
   cyl(.58,.58,.2,steel,-1.92,.02,0);
   const pump=cyl(.56,.44,.92,darkSteel,-2.32,.02,0);pump.scale.set(1,1.08,1.1);
   cyl(.46,.35,.18,edgeSteel,-2.82,.02,0);
   cyl(.31,.31,.25,steel,-2.98,.02,0);
   // Pump volute suggestion and inlet/outlet flanges.
   const volute=mesh(new THREE.TorusGeometry(.49,.17,24,80,Math.PI*1.75),steel,-2.37,.12,0);volute.rotation.y=Math.PI/2;volute.rotation.z=-.7;
   cyl(.3,.3,.18,edgeSteel,-2.38,.66,0);
   cyl(.29,.29,.14,darkSteel,-2.38,.82,0);
   cyl(.29,.29,.17,steel,-2.38,-.58,0);
   // Pump flange bolts.
   for(let a=0;a<12;a++){const ang=a*Math.PI*2/12;mesh(new THREE.SphereGeometry(.055,12,10),edgeSteel,-2.9,.02+Math.cos(ang)*.37,Math.sin(ang)*.37)}
   // Terminal box and cable route.
   box(.92,.37,.78,darkSteel,.45,1.02,0);
   box(.76,.055,.64,edgeSteel,.45,1.235,0);
   for(let x of [.18,.45,.72])box(.07,.07,.07,black,x,1.29,.08);
   const cablePts=[new THREE.Vector3(.55,1.2,.25),new THREE.Vector3(.8,1.52,.45),new THREE.Vector3(1.15,1.62,.5),new THREE.Vector3(1.3,1.4,.44)];
   const cableCurve=new THREE.CatmullRomCurve3(cablePts);
   mesh(new THREE.TubeGeometry(cableCurve,40,.045,12,false),black,0,0,0);
   // Bearing housings and sensor nodes.
   box(.52,.22,.62,black,-1.02,.83,0);box(.45,.08,.55,edgeSteel,-1.02,.98,0);
   box(.38,.22,.42,black,.98,.85,0);box(.34,.07,.38,edgeSteel,.98,.98,0);
   const sensorPositions=[[-1.02,1.12,.04],[.98,1.11,0],[.4,1.36,-.12]];
   const sensorMeshes=[];
   sensorPositions.forEach(function(p,i){const pad=box(.23,.1,.23,cyanMat.clone(),p[0],p[1],p[2]);const dot=mesh(new THREE.SphereGeometry(.075,18,12),glowMat.clone(),p[0],p[1]+.08,p[2]);const ring=mesh(new THREE.TorusGeometry(.15,.012,8,36),new THREE.MeshBasicMaterial({color:0x65e4f5,transparent:true,opacity:.8}),p[0],p[1]+.1,p[2]);ring.rotation.x=Math.PI/2;sensorMeshes.push({pad:pad,dot:dot,ring:ring})});
   // Surface details and foot bolts.
   for(let x of [-1.92,1.92])for(let z of [-.82,.82])mesh(new THREE.CylinderGeometry(.08,.08,.06,20),edgeSteel,x,-1.025,z);
   // Thin luminous diagnostic trace wrapping the housing.
   const tracePts=[];for(let i=0;i<=80;i++){const a=(i/80)*Math.PI*2;tracePts.push(new THREE.Vector3(.15,.02+1.01*Math.cos(a),.0+1.01*Math.sin(a)))}
   const trace=new THREE.CatmullRomCurve3(tracePts);mesh(new THREE.TubeGeometry(trace,120,.008,6,false),cyanMat,0,0,0);
   // Ground plane and technical rings.

   const grid=new THREE.GridHelper(20,40,0x087c99,0x15374a);grid.position.y=-1.315;grid.material.transparent=true;grid.material.opacity=.22;scene.add(grid);
   const halo=new THREE.Mesh(new THREE.TorusGeometry(3.15,.012,8,120),new THREE.MeshBasicMaterial({color:0x00a6c7,transparent:true,opacity:.32}));halo.rotation.x=Math.PI/2;halo.position.y=-1.27;root.add(halo);
   const ring2=new THREE.Mesh(new THREE.TorusGeometry(2.45,.006,6,120),new THREE.MeshBasicMaterial({color:0x7bdff0,transparent:true,opacity:.2}));ring2.rotation.x=Math.PI/2;ring2.position.y=-1.265;root.add(ring2);
   // Dust-like points for atmospheric depth.
   const points=new Float32Array(100*3);for(let i=0;i<100;i++){points[i*3]=(Math.sin(i*53.11)*.5)*11;points[i*3+1]=(Math.sin(i*23.33)*.5+.5)*4-1.3;points[i*3+2]=(Math.sin(i*12.13)*.5)*8}
   const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(points,3));const dust=new THREE.Points(pg,new THREE.PointsMaterial({color:0x53cfe1,size:.018,transparent:true,opacity:.36}));scene.add(dust);

  let selected=0, rotation=-.1, tilt=0, currentRotation=-.1, currentTilt=0;
  let visible=false, dragging=false, px=0,py=0,frame=0,last=0,failed=false;
  const cameraTarget=new THREE.Vector3(-.25,-.04,0);
  const direction=new THREE.Vector3(4.3,2.9,8.2).normalize();
  function resize(){
    if(failed)return;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    renderer.setSize(w,h,false);camera.aspect=w/h;
    const distance=Math.max(9,9.6/camera.aspect);
    camera.position.copy(cameraTarget).addScaledVector(direction,distance);
    camera.lookAt(cameraTarget);camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function select(name){
    selected=({bearing:0,motor:1,thermal:2})[name]??0;
    sensorMeshes.forEach((s,i)=>{
      s.pad.material.color.setHex(i===selected?0x92f2ff:0x00a6c7);
      s.pad.material.emissiveIntensity=i===selected?2.6:.7;
      s.dot.scale.setScalar(i===selected?1.45:.85);
      s.ring.material.opacity=i===selected?.97:.25;
      s.ring.scale.setScalar(i===selected?1.8:1);
    });
    renderer.render(scene,camera);
  }
  function tick(time){
    if(!visible||document.hidden||failed||reduced){frame=0;return}
    frame=requestAnimationFrame(tick);
    if(time-last<29)return;
    last=time;
    currentRotation+=(rotation-currentRotation)*.14;
    currentTilt+=(tilt-currentTilt)*.14;
    root.rotation.y=currentRotation;
    root.rotation.x=currentTilt;
    sensorMeshes[selected].ring.scale.setScalar(1.65+Math.sin(time*.004)*.22);
    renderer.render(scene,camera);
  }
  function setLoop(){
    if(visible&&!document.hidden&&!reduced&&!failed&&!frame)frame=requestAnimationFrame(tick);
    else if((!visible||document.hidden||failed)&&frame){cancelAnimationFrame(frame);frame=0;}
  }
  function rotate(dx,dy){
    rotation+=dx;tilt=Math.max(-.33,Math.min(.33,tilt+dy));
    if(reduced){currentRotation=rotation;currentTilt=tilt;root.rotation.y=rotation;root.rotation.x=tilt;renderer.render(scene,camera);}
  }
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;dragging=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;rotate((e.clientX-px)*.006,(e.clientY-py)*.004);px=e.clientX;py=e.clientY;});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>dragging=false);
  const controls=document.createElement('div');controls.className='twin-controls';
  for(const [label,delta,mark] of [['Rotate model left',-.25,'←'],['Rotate model right',.25,'→']]){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.textContent=mark;b.addEventListener('click',()=>rotate(delta,0));controls.append(b);
  }
  stage.append(controls);
  window.addEventListener('mg-sensor',e=>{if(!failed)select(e.detail.sensor);});
  resize();select(activeSensor);
  stage.classList.add('ready');
  document.getElementById('twinMode').textContent='INTERACTIVE 3D MODEL / SIMULATION';
  document.getElementById('twinHint').textContent='Drag or use arrows to rotate · select a sensor';
  const ro=new ResizeObserver(resize);ro.observe(stage);
  const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);setLoop();});
  io.observe(stage);
  document.addEventListener('visibilitychange',setLoop);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;setLoop();ro.disconnect();io.disconnect();stage.classList.remove('ready');controls.remove();document.getElementById('twinMode').textContent='MACHINE VISUAL / SIMULATED ASSET';document.getElementById('twinHint').textContent='Select a numbered point on the illustration';});
}
