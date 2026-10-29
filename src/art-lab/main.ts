import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createTerrain } from './Terrain';
import { createArchitecture } from './Architecture';
import { createGreenery } from './Greenery';
import { createFamilyStudy, type FamilySelection } from './FamilyStudy';
import { createScalePeople } from './ScalePeople';
import { createCourtyardStudy } from './CourtyardStudy';

const study=new URLSearchParams(location.search).get('study');
const isFamily=study==='family',isCourtyard=study==='courtyard',isExpanded=isFamily||isCourtyard;
if(isFamily){
  document.title='Miasto · Rodzina bloków B3';
  document.getElementById('study-description')!.textContent='B3 · rodzina bloków · etap 1';
  const link=document.getElementById('study-switch') as HTMLAnchorElement;
  link.textContent='← Wzorcowy wycinek';link.href='art-lab.html';
  document.getElementById('family-variants')!.hidden=false;
}
if(isCourtyard){
  document.title='Miasto · Podwórko B3';
  document.getElementById('study-description')!.textContent='B3 · jedno podwórko · etap 2';
  const link=document.getElementById('courtyard-link') as HTMLAnchorElement;
  link.textContent='Wzorcowy wycinek';link.href='art-lab.html';
}

// This entry is deliberately not imported by the city: no production renderer changes.
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xe9e4d7);
const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,.5,isExpanded?500:140);
const start=new THREE.Vector3(23,19,28), target=new THREE.Vector3(0,3.4,0);
let family:ReturnType<typeof createFamilyStudy>|null=null;
let courtyard:ReturnType<typeof createCourtyardStudy>|null=null;
let currentView='garden';
const fitPosition=(p:THREE.Vector3,t:THREE.Vector3)=>{
  if(isCourtyard&&currentView==='street')return p.clone();
  const bounded=family??courtyard;
  if(!bounded)return p.clone().sub(t).multiplyScalar(Math.max(1,.95/camera.aspect)).add(t);
  // Fit all eight real bounds corners; long and L-shaped blocks need more than width-only zoom.
  const bounds=bounded.getBounds(),direction=p.clone().sub(t).normalize();
  const right=new THREE.Vector3(0,1,0).cross(direction).normalize(),up=direction.clone().cross(right);
  const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  let distance=7;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const point=new THREE.Vector3(x,y,z).sub(t);
    distance=Math.max(distance,point.dot(direction)+Math.max(Math.abs(point.dot(right))/(tangent*camera.aspect*.9),Math.abs(point.dot(up))/(tangent*.82)));
  }
  return direction.multiplyScalar(distance).add(t);
};
camera.position.copy(fitPosition(start,target));
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.info.autoReset=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.domElement.setAttribute('aria-label','Obracana makieta fragmentu Osiedla Słonecznego');
document.body.prepend(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.copy(target);controls.enableDamping=true;controls.dampingFactor=.08;
controls.minDistance=7;controls.maxDistance=isExpanded?330:110;controls.maxPolarAngle=Math.PI*.48;
controls.enablePan=true;controls.update();
scene.add(new THREE.HemisphereLight(0xe9f2fa,0xb6b28f,2.0));
const sun=new THREE.DirectionalLight(0xffedc9,3.1);
sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-15,right:15,top:20,bottom:-15,near:1,far:65});
sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;sun.shadow.radius=3;scene.add(sun);
if(isExpanded){
  sun.position.set(-32,55,28);
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:isCourtyard?48:35,bottom:isCourtyard?-48:-35,far:180});
  sun.shadow.camera.updateProjectionMatrix();
}
const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({color:0x53604b,opacity:.15}));
backdrop.rotation.x=-Math.PI/2;backdrop.position.y=-.64;backdrop.receiveShadow=true;scene.add(backdrop);
const world=new THREE.Group();scene.add(world);
family=isFamily?createFamilyStudy():null;
courtyard=isCourtyard?createCourtyardStudy():null;
const greenery=isExpanded?null:createGreenery();
if(family)world.add(family.group);
else if(courtyard)world.add(courtyard.group);
else {world.add(createTerrain(),createArchitecture(),createScalePeople());world.add(greenery!.group);}

const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
const renderTarget=new THREE.WebGLRenderTarget(size.x,size.y,{samples:4});
const composer=new EffectComposer(renderer,renderTarget);composer.addPass(new RenderPass(scene,camera));
const ao=new SSAOPass(scene,camera,innerWidth,innerHeight);
ao.kernelRadius=.65;ao.minDistance=.0008;ao.maxDistance=.055;
composer.addPass(ao);composer.addPass(new OutputPass());
const debug={ready:true,frames:0,view:'garden',getMetrics:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,camera:camera.position.toArray(),target:controls.target.toArray(),canvases:document.querySelectorAll('canvas').length})};
Object.assign(window,{__ART_LAB__:debug});
document.getElementById('loading')!.remove();
const poses={garden:{p:start,t:target},street:{p:new THREE.Vector3(15,7.8,19),t:new THREE.Vector3(-.5,4,-1.5)},rear:{p:new THREE.Vector3(-23,20,-28),t:new THREE.Vector3(-2,4,-3)},plan:{p:new THREE.Vector3(.1,45,20),t:new THREE.Vector3(0,3.4,0)}};
let destination:typeof poses.garden|null=null;
const ids=['garden','street','rear','plan'] as const;
for(const id of ids)document.getElementById(`view-${id}`)!.addEventListener('click',()=>{
  destination=poses[id];debug.view=id;currentView=id;
  controls.maxPolarAngle=isCourtyard&&id==='street'?Math.PI*.499:Math.PI*.48;
  for(const key of ids)document.getElementById(`view-${key}`)!.setAttribute('aria-pressed',String(key===id));
});
controls.addEventListener('start',()=>{destination=null;});
function frameFamily(){
  const bounded=family??courtyard;
  if(!bounded)return;
  const bounds=bounded.getBounds(),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  center.y=4;
  const span=Math.max(size.x,size.z,15);
  poses.garden={p:center.clone().add(new THREE.Vector3(span*.85,span*.62,span*1.13)),t:center.clone()};
  if(courtyard)poses.garden={p:center.clone().add(new THREE.Vector3(-span*.9,span*.9,span*1.05)),t:center.clone()};
  poses.street={p:center.clone().add(new THREE.Vector3(span*.6,span*.23,span*.92)),t:center.clone()};
  if(courtyard)poses.street={p:new THREE.Vector3(-15,1.8,6),t:new THREE.Vector3(-8.4,1.6,.41)};
  poses.rear={p:center.clone().add(new THREE.Vector3(-span*.85,span*.62,-span*1.13)),t:center.clone()};
  poses.plan={p:center.clone().add(new THREE.Vector3(.1,span*1.65,span*.45)),t:center.clone()};
  destination=poses[debug.view as keyof typeof poses];
}
for(const value of ['all','short','long','corner'] as FamilySelection[]){
  document.getElementById(`family-${value}`)!.addEventListener('click',()=>{
    family?.select(value);frameFamily();
    for(const id of ['all','short','long','corner'])document.getElementById(`family-${id}`)!.setAttribute('aria-pressed',String(id===value));
  });
}
if(isExpanded){frameFamily();camera.position.copy(fitPosition(poses.garden.p,poses.garden.t));controls.target.copy(poses.garden.t);controls.update();}
const dialog=document.getElementById('reference') as HTMLDialogElement;
document.getElementById('reference-open')!.addEventListener('click',()=>dialog.showModal());
document.getElementById('reference-close')!.addEventListener('click',()=>dialog.close());
const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);destination=poses[debug.view as keyof typeof poses];};
addEventListener('resize',resize);
let previous=performance.now();let elapsed=0;let frame=0;
const render=()=>{
  frame=requestAnimationFrame(render);
  const now=performance.now(),dt=Math.min((now-previous)/1000,.05);previous=now;elapsed+=dt;
  if(destination){const a=1-Math.exp(-dt*7),p=fitPosition(destination.p,destination.t);camera.position.lerp(p,a);controls.target.lerp(destination.t,a);if(camera.position.distanceTo(p)<.02)destination=null;}
  controls.update();greenery?.update(elapsed);courtyard?.update(elapsed);
  renderer.info.reset();composer.render();debug.frames++;
};
render();
if(import.meta.hot)import.meta.hot.dispose(()=>{
  cancelAnimationFrame(frame);removeEventListener('resize',resize);controls.dispose();
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
  scene.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v);}}});
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
  composer.dispose();ao.dispose();renderer.dispose();renderer.domElement.remove();
});
