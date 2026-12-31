import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.js';

// One original Blender assembly, one perspective camera, one reversible narrative.
// Blender coordinates -> glTF Y-up. Animation time is sampled, never integrated.
const vec = v => new THREE.Vector3(v[0],v[2],-v[1]);
const shots = [
  {angle:25, elevation:17, distance:10.3, target:[0,0,1.20], frame:1, tilt:-.045, wire:0},
  {angle:-39,elevation:28,distance:10.1,target:[0,0,1.35],frame:1,tilt:.09,wire:0},
  {angle:18,elevation:18,distance:10.3,target:[-.25,0,1.62],frame:36,tilt:0,wire:0},
  {angle:-9,elevation:12,distance:14.9,target:[1.3,0,1.3],frame:96,tilt:.035,wire:0},
  {angle:28,elevation:14,distance:5.0,target:[1.43,0,1.46],frame:96,tilt:0,wire:0},
  {angle:-20,elevation:20,distance:12,target:[.6,0,1.5],frame:66,tilt:0,wire:1},
  {angle:5,elevation:26,distance:9.3,target:[.1,0,1.5],frame:36,tilt:0,wire:.7},
  {angle:42,elevation:19,distance:10.3,target:[0,0,1.3],frame:132,tilt:-.03,wire:.12},
  {angle:-34,elevation:15,distance:11.2,target:[0,0,1.15],frame:132,tilt:.02,wire:0},
  {angle:25,elevation:17,distance:10.3,target:[0,0,1.20],frame:132,tilt:-.035,wire:0}
];
const sensorPoints={bearing:[-1.53,-.25,1.95],motor:[.15,-.18,2.36],thermal:[1.85,-.23,2.37]};
const clamp=THREE.MathUtils.clamp;
const radians=THREE.MathUtils.degToRad;
function interpolate(p){
  const idx=Math.min(shots.length-2,Math.floor(clamp(p,0,shots.length-1)));
  const t=clamp(p-idx,0,1), k=t*t*(3-2*t),a=shots[idx],b=shots[idx+1];
  const mix=key=>THREE.MathUtils.lerp(a[key],b[key],k);
  return {angle:mix('angle'),elevation:mix('elevation'),distance:mix('distance'),frame:mix('frame'),tilt:mix('tilt'),wire:mix('wire'),target:vec(a.target).lerp(vec(b.target),k)};
}
export {interpolate,shots};
export async function createModel(canvas,context,onLost){
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const mobile=matchMedia('(max-width:899px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.15:1.5));
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new THREE.Scene(),studio=new THREE.Scene();
  studio.background=new THREE.Color(0x718a9c);
  function lightPanel(color,intensity,size,position){
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide}));
    panel.position.set(...position);panel.lookAt(0,1,0);studio.add(panel);
  }
  lightPanel(0xe4f4ff,4.8,[8,4],[-5,6,5]);lightPanel(0x8bcedf,1.8,[5,7],[5,3,-6]);lightPanel(0xffffff,3.6,[4,6],[0,6,0]);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const env=pmrem.fromScene(studio,.15);scene.environment=env.texture;scene.environmentIntensity=1.05;
  pmrem.dispose();studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  scene.add(new THREE.HemisphereLight(0xd4edff,0x596c77,1.1));
  const key=new THREE.DirectionalLight(0xfff5e4,2.85);key.position.set(-5,7,6);scene.add(key);
  const rim=new THREE.DirectionalLight(0xa3eaff,2.4);rim.position.set(4,3,-5);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xcddded,.85);fill.position.set(3,2,5);scene.add(fill);
  const gltf=await new GLTFLoader().loadAsync(new URL('./machine/machine.glb',import.meta.url).href);
  const floatRoot=new THREE.Group();scene.add(floatRoot);floatRoot.add(gltf.scene);
  const mixer=new THREE.AnimationMixer(gltf.scene);
  const actions=gltf.animations.map(clip=>mixer.clipAction(clip).play());
  const camera=new THREE.PerspectiveCamera(35,1,.08,130);
  const originals=new Map(),wireMeshes=[];
  const wireMaterial=new THREE.MeshBasicMaterial({color:0x46d7f2,wireframe:true,transparent:true,opacity:0,depthWrite:false});
  // Separate original materials from their digital representation; never alter exported assets.
  const candidates=[];
  gltf.scene.traverse(obj=>{
    if(!obj.isMesh)return;
    const arr=Array.isArray(obj.material)?obj.material:[obj.material];
    for(const mat of arr)if(mat?.color&&!originals.has(mat))originals.set(mat,{color:mat.color.clone(),rough:mat.roughness,metal:mat.metalness,emissive:mat.emissive?.clone(),emissiveIntensity:mat.emissiveIntensity});
    if(/stator|volute|rotor|bearing flange|motor shaft|coupling hub|end bell|impeller/i.test(obj.name))candidates.push(obj);
  });
  for(const mesh of candidates.slice(0,22)){
    const wire=new THREE.Mesh(mesh.geometry,wireMaterial);wire.scale.setScalar(1.002);wire.visible=false;wire.renderOrder=3;mesh.add(wire);wireMeshes.push(wire);
  }
  const ringMat=new THREE.MeshBasicMaterial({color:0x70e8fe,transparent:true,opacity:0,depthTest:false,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.125,.012,8,40),ringMat);ring.renderOrder=20;floatRoot.add(ring);
  const pulses=Object.entries(sensorPoints).map(([id,point])=>{
    const dot=new THREE.Mesh(new THREE.SphereGeometry(.038,12,8),new THREE.MeshBasicMaterial({color:0x7be8ff,transparent:true,opacity:0,depthTest:false}));dot.position.copy(vec(point));dot.renderOrder=21;floatRoot.add(dot);return{id,dot};
  });
  const tint=new THREE.Color(0x1584a6),heat=new THREE.Color(0xeab16c),emission=new THREE.Color(0x14748f);
  let p=0,desired=0,yaw=0,sensor='bearing',drag=null,raf=0,last=0,lost=false;
  function draw(){
    if(lost||canvas.hidden||renderer.getContext().isContextLost())return;
    const shot=interpolate(p), a=radians(shot.angle)+yaw, e=radians(shot.elevation);
    const aspect=Math.max(1,canvas.clientWidth)/Math.max(1,canvas.clientHeight);
    // Narrow screens use a wider framing distance rather than crop components.
    const factor=Math.max(1,1.25/aspect);
    const dist=shot.distance*factor;
    const offset=new THREE.Vector3(Math.sin(a)*Math.cos(e)*dist, Math.sin(e)*dist, Math.cos(a)*Math.cos(e)*dist);
    camera.position.copy(shot.target).add(offset);camera.lookAt(shot.target);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    floatRoot.rotation.set(shot.tilt,0,shot.tilt*.65);floatRoot.position.y=.1*Math.sin(p*1.16);
    for(const action of actions){action.enabled=true;action.paused=false;}
    mixer.setTime(clamp(shot.frame/24,.04167,5.499));
    for(const [mat,base] of originals){
      const sensorMat=/sensor/i.test(mat.name);
      mat.color.copy(base.color).lerp(sensorMat?heat:tint,shot.wire*(sensorMat?.65:.36));
      mat.roughness=THREE.MathUtils.lerp(base.rough??.45,.45,shot.wire);
      if(mat.emissive){mat.emissive.copy(base.emissive||new THREE.Color(0));mat.emissive.lerp(emission,shot.wire*.57);mat.emissiveIntensity=THREE.MathUtils.lerp(base.emissiveIntensity??1,.47,shot.wire);}
    }
    wireMaterial.opacity=shot.wire*.21;for(const mesh of wireMeshes)mesh.visible=shot.wire>.025;
    const sensing=Math.max(0,1-Math.abs(p-2)/.75),digital=shot.wire;
    const signal=Math.max(sensing,digital*.75);
    ring.visible=signal>.025;ringMat.opacity=signal*.95;ring.position.copy(vec(sensorPoints[sensor]));ring.quaternion.copy(camera.quaternion);
    pulses.forEach(({id,dot})=>{dot.visible=signal>.025;dot.material.opacity=signal*(id===sensor?1:.55);dot.material.color.set(id==='thermal'&&digital>.5?0xf7bf75:0x72e6f9);});
    renderer.render(scene,camera);
    canvas.dataset.drawCalls=String(renderer.info.render.calls);
    canvas.dataset.sceneProgress=p.toFixed(3);
  }
  function animate(now){
    raf=0;if(lost||canvas.hidden||document.hidden)return;
    const dt=Math.min(.06,(now-(last||now-16))/1000);last=now;
    const delta=desired-p;p+=delta*(1-Math.exp(-dt*17));
    if(Math.abs(delta)<.002)p=desired;
    draw();if(Math.abs(desired-p)>.001)raf=requestAnimationFrame(animate);
  }
  function schedule(){if(!raf&&!lost&&!canvas.hidden&&!document.hidden)raf=requestAnimationFrame(animate);}
  function resize(){if(!canvas.hidden){renderer.setSize(Math.max(1,canvas.clientWidth),Math.max(1,canvas.clientHeight),false);draw();}}
  const ro=new ResizeObserver(resize);ro.observe(canvas.parentElement);
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag=e.clientX;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(drag!==null){yaw=clamp(yaw+(e.clientX-drag)*.006,-.65,.65);drag=e.clientX;draw();}});
  const end=()=>{drag=null;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){p=desired;draw();}});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;ro.disconnect();cancelAnimationFrame(raf);onLost();});
  return {
    setProgress(value){desired=clamp(value,0,shots.length-1);schedule();},
    setSensor(value){sensor=value;draw();},
    resize,
  };
}
