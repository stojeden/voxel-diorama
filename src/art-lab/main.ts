import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createTerrain } from './Terrain';
import { createArchitecture } from './Architecture';
import { createGreenery } from './Greenery';

// This entry is deliberately not imported by the city: no production renderer changes.
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xe9e4d7);
const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,.5,140);
const start=new THREE.Vector3(23,19,28), target=new THREE.Vector3(0,3.4,0);
const fitPosition=(p:THREE.Vector3,t:THREE.Vector3)=>p.clone().sub(t).multiplyScalar(Math.max(1,.95/camera.aspect)).add(t);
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
controls.minDistance=7;controls.maxDistance=110;controls.maxPolarAngle=Math.PI*.48;
controls.enablePan=true;controls.update();
scene.add(new THREE.HemisphereLight(0xe9f2fa,0xb6b28f,2.0));
const sun=new THREE.DirectionalLight(0xffedc9,3.1);
sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-15,right:15,top:20,bottom:-15,near:1,far:65});
sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;sun.shadow.radius=3;scene.add(sun);
const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({color:0x53604b,opacity:.15}));
backdrop.rotation.x=-Math.PI/2;backdrop.position.y=-.64;backdrop.receiveShadow=true;scene.add(backdrop);
const world=new THREE.Group();scene.add(world);
world.add(createTerrain(),createArchitecture());
const greenery=createGreenery();world.add(greenery.group);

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
  destination=poses[id];debug.view=id;
  for(const key of ids)document.getElementById(`view-${key}`)!.setAttribute('aria-pressed',String(key===id));
});
controls.addEventListener('start',()=>{destination=null;});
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
  controls.update();greenery.update(elapsed);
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
