import * as THREE from 'three';

type Axis='x'|'z';
interface Opening {
  pane:THREE.Box3;
  axis:Axis;
  face:number;
  sign:number;
  shift:number;
  cut:THREE.Box3;
}
const unit=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5));
const dimensions=['x','y','z'] as const;
function bounds(m:THREE.Matrix4){return unit.clone().applyMatrix4(m);}
function toMatrix(box:THREE.Box3){
  const size=box.getSize(new THREE.Vector3());
  return new THREE.Matrix4().makeScale(size.x,size.y,size.z).setPosition(box.getCenter(size));
}

// Peel off disjoint slabs around the intersection. Leave the far side of
// each building solid so a window cannot cut the rooms on the opposite side.
function subtract(box:THREE.Box3,cut:THREE.Box3){
  // Adjacent cuts share exact boundaries. Box3.intersectsBox also accepts
  // touching faces, which would produce coincident zero-scale instances
  // and singular normal transforms as the next storey is carved out.
  const epsilon=1e-5;
  for(const a of dimensions){
    if(cut.max[a]<=box.min[a]+epsilon||cut.min[a]>=box.max[a]-epsilon)return [box];
  }
  const rest=box.clone(),pieces:THREE.Box3[]=[];
  for(const a of dimensions){
    if(cut.min[a]>rest.min[a]+epsilon){
      const lo=rest.clone();lo.max[a]=rest.min[a]=cut.min[a];pieces.push(lo);
    }
    if(cut.max[a]<rest.max[a]-epsilon){
      const hi=rest.clone();hi.min[a]=rest.max[a]=cut.max[a];pieces.push(hi);
    }
  }
  return pieces;
}

// The original glass, frame and body batches use local, axis-aligned unit
// boxes. Pairs of school panes and triples in the plant share one opening.
function openings(walls:THREE.Box3[],glass:THREE.InstancedMesh[],station:boolean){
  const windows:Opening[]=[];
  const m=new THREE.Matrix4(),p=new THREE.Vector3();
  for(const mesh of glass)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    const pane=bounds(m);
    pane.getCenter(p);
    const axis=pane.max.x-pane.min.x<pane.max.z-pane.min.z?'x':'z';
    const u=axis==='x'?'z':'x';
    for(const wall of walls){
      if(p.y<wall.min.y||p.y>wall.max.y||p[u]<wall.min[u]||p[u]>wall.max[u])continue;
      const sign=p[axis]>wall.max[axis]?1:-1;
      const face=sign>0?wall.max[axis]:wall.min[axis];
      const gap=(p[axis]-face)*sign;
      if(gap<=0||gap>.18)continue; // exclude connector and clerestory
      const neighbour=windows.find(w=>w.axis===axis&&w.face===face&&w.sign===sign&&
        w.pane.max.y>pane.min.y&&w.pane.min.y<pane.max.y&&
        w.pane.max[u]+.07>pane.min[u]&&w.pane.min[u]-.07<pane.max[u]);
      if(neighbour)neighbour.pane.union(pane);
      else windows.push({pane,axis,face,sign,shift:-sign*((station?.11:.20)+gap),cut:new THREE.Box3()});
      break;
    }
  }
  for(const {pane,cut,axis,face,sign} of windows){
    // Leave a lip in front of the frameless station glazing.
    cut.copy(pane).expandByScalar(station?-.025:.073);
    cut.min[axis]=face-(sign>0?.31:.24);
    cut.max[axis]=face+(sign>0?.24:.31);
  }
  return windows;
}

function install(site:THREE.Object3D,prefix:string,wallNames:string[],glassNames:string[],detailName?:string){
  const batch=(name:string)=>site.getObjectByName(prefix+' / '+name) as THREE.InstancedMesh;
  const wallMeshes=wallNames.map(batch),glass=glassNames.map(batch);
  const walls:THREE.Box3[]=[],m=new THREE.Matrix4();
  for(const mesh of wallMeshes)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);walls.push(bounds(m));
  }
  const windows=openings(walls,glass,prefix==='Rail');
  if(!windows.length)return;
  // Rebuild only instance buffers before the first upload. Shared unit boxes,
  // shader hooks and the order of the school glass pairs are left intact.
  function fit(mesh:THREE.InstancedMesh,kind:'wall'|'trim'|'detail'){
    const matrices:THREE.Matrix4[]=[],colors:number[]=[];
    const tint=new THREE.Color();
    for(let i=0;i<mesh.count;i++){
      const matrix=new THREE.Matrix4();
      mesh.getMatrixAt(i,matrix);
      const box=bounds(matrix),p=box.getCenter(new THREE.Vector3());
      let parts=[matrix];
      if(kind!=='wall'){
        const frame=windows.find(({cut,pane,axis})=>{
          if(!cut.containsPoint(p))return false;
          // Outer drip caps and coloured jambs stay on the street side.
          const u=axis==='x'?'z':'x';
          return kind!=='detail'||(p.y>pane.min.y&&p.y<pane.max.y&&p[u]>pane.min[u]&&p[u]<pane.max[u]);
        });
        if(frame){
          const {axis,shift}=frame;
          matrix.elements[axis==='x'?12:14]+=shift;
        }
      }
      // The school stairwell has a painted continuous panel in front of
      // the plaster. Cut that panel too, keeping the colour between bays.
      const backing=kind==='detail'&&windows.some(({cut,axis})=>{
        const u=axis==='x'?'z':'x';
        return box.intersectsBox(cut)&&box.min[u]<cut.min[u]&&box.max[u]>cut.max[u]&&
          box.min.y<cut.min.y&&box.max.y>cut.max.y;
      });
      if(kind==='wall'||backing){
        let pieces=[box];
        for(const {cut} of windows)if(cut.intersectsBox(box))pieces=pieces.flatMap(piece=>subtract(piece,cut));
        parts=pieces.map(toMatrix);
      }
      matrices.push(...parts);
      if(mesh.instanceColor){
        mesh.getColorAt(i,tint);
        for(let j=0;j<parts.length;j++)colors.push(tint.r,tint.g,tint.b);
      }
    }
    if(matrices.length!==mesh.count){
      mesh.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(matrices.length*16),16);
      mesh.count=matrices.length;
      if(mesh.instanceColor)mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(colors),3);
    }
    matrices.forEach((value,i)=>mesh.setMatrixAt(i,value));
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
  }
  for(const mesh of wallMeshes)fit(mesh,'wall');
  for(const mesh of [...glass,batch('frame')])fit(mesh,'trim');
  const detail=detailName&&site.getObjectByName(detailName);
  if(detail instanceof THREE.InstancedMesh)fit(detail,'detail');
  const art=site.getObjectByName('School / relay and drawings');
  if(art instanceof THREE.Mesh){
    // The drawings, noticeboard and gym mural share an atlas and a draw.
    // Move only the paper attached to the classroom glass.
    const geometry=art.geometry.clone(),position=geometry.getAttribute('position');
    const p=new THREE.Vector3();
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);
      const window=windows.find(w=>w.axis==='z'&&w.cut.containsPoint(p));
      if(window)position.setZ(i,p.z+window.shift);
    }
    geometry.computeBoundingSphere();
    art.geometry=geometry;
  }
}

/** Opt-in once after furnishing, before weather binding. Work in the same
 * local frames as the site builders, including the rotated rail station. */
export function recessServiceWindows(root:THREE.Group){
  const school=root.getObjectByName('Sunny / school');
  const heating=root.getObjectByName('Sunny / heating plant');
  const tower=root.getObjectByName('Sunny / broadcast tower');
  const office=root.getObjectByName('B3 / przystanek kolejki do osadzenia');
  if(school)install(school,'School',['cream'],['glassLight'],'Services / Sunny / school');
  if(heating)install(heating,'Heating',['warm','cream'],['glass','glassLight'],'Industrial / Sunny / heating plant');
  if(tower)install(tower,'Tower',['cream'],['glass']);
  if(office)install(office,'Rail',['cream'],['glass']);
}
