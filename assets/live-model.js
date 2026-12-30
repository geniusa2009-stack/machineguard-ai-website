import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.js';

// Coordinates and framing come from the authored Blender studio camera.
// Blender (x,y,z) becomes glTF Y-up (x,z,-y).
const vec = v => new THREE.Vector3(v[0],v[2],-v[1]);
const poses = [
  {camera:[4.8,-10.5,6.3],target:[0,0,1.25],scale:7.6,frame:1},
  {camera:[1.9,-10.5,5.9],target:[-.52,0,1.50],scale:6.1,frame:36},
  {camera:[2,-12.5,6.1],target:[.70,0,1.33],scale:9.1,frame:66},
  {camera:[1.4,-14,6.1],target:[1.35,0,1.3],scale:10.95,frame:96},
  {camera:[5.5,-10,5.5],target:[0,0,1.30],scale:7.5,frame:132}
];
const sensorPoints={bearing:[-1.53,-.25,1.95],motor:[.15,-.18,2.36],thermal:[1.85,-.23,2.37]};
export async function createModel(canvas,context,onLost) {
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene();
  const studio=new THREE.Scene();studio.background=new THREE.Color(0xb7c1c5);
  const lightPanel=(color,intensity,size,position)=>{
    const p=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide}));
    p.position.set(...position);p.lookAt(0,1,0);studio.add(p);
  };
  lightPanel(0xffffff,4.0,[8,5],[-4,5,3]);lightPanel(0xd2edff,2.1,[7,4],[4,4,4]);lightPanel(0xffffff,3.2,[5,5],[0,5,-5]);
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(studio,0.15).texture;scene.environmentIntensity=0.85;
  pmrem.dispose();
  studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  scene.add(new THREE.HemisphereLight(0xf2f9ff,0x6c7f82,1.15));
  const key=new THREE.DirectionalLight(0xfff3df,2.2);key.position.set(-5,8,6);scene.add(key);
  const fill=new THREE.DirectionalLight(0xc4eaff,1.35);fill.position.set(4,5,-5);scene.add(fill);
  const gltf=await new GLTFLoader().loadAsync(new URL('./machine/machine.glb',import.meta.url).href);
  scene.add(gltf.scene);
  const mixer=new THREE.AnimationMixer(gltf.scene);
  const actions=gltf.animations.map(clip=>mixer.clipAction(clip).play());
  const camera=new THREE.OrthographicCamera(-4,4,3,-3,0.1,100);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.13,.013,8,40),new THREE.MeshBasicMaterial({color:0x00a6c7,depthTest:false,transparent:true,opacity:.93}));
  ring.renderOrder=20;scene.add(ring);
  let p=0,sensor='bearing',yaw=0,drag=null,scale=7.6;
  const target=new THREE.Vector3(),pos=new THREE.Vector3();
  function draw() {
    if(canvas.hidden||renderer.getContext().isContextLost())return;
    const fp=p<=1?p:p<=2?1+2*(p-1):3+(p-2);
    const i=Math.min(3,Math.floor(fp)),t=Math.min(1,fp-i),a=poses[i],b=poses[i+1];
    const lerp=(x,y)=>x+(y-x)*t;
    target.copy(vec(a.target)).lerp(vec(b.target),t);
    pos.copy(vec(a.camera)).lerp(vec(b.camera),t);
    if(yaw){pos.sub(target).applyAxisAngle(new THREE.Vector3(0,1,0),yaw).add(target);}
    camera.position.copy(pos);camera.lookAt(target);
    scale=lerp(a.scale,b.scale);
    const aspect=Math.max(1,canvas.clientWidth)/Math.max(1,canvas.clientHeight);
    camera.left=-scale/2;camera.right=scale/2;camera.top=scale/(2*aspect);camera.bottom=-scale/(2*aspect);camera.updateProjectionMatrix();
    for(const action of actions){action.enabled=true;action.paused=false;}
    mixer.setTime(Math.min(5.499,lerp(a.frame,b.frame)/24));
    ring.visible=Math.abs(p-1)<.34;ring.position.copy(vec(sensorPoints[sensor]));ring.quaternion.copy(camera.quaternion);
    renderer.render(scene,camera);
  }
  function resize() {
    if(!canvas.hidden){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw();}
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas.parentElement);
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag=e.clientX;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(drag!==null){yaw=THREE.MathUtils.clamp(yaw+(e.clientX-drag)*.007,-.8,.8);drag=e.clientX;draw();}});
  const end=()=>{drag=null;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ro.disconnect();onLost();});
  return {setProgress(value){if(Math.abs(value-p)>.0001){p=value;draw();}},setSensor(value){sensor=value;draw();},resize};
}
