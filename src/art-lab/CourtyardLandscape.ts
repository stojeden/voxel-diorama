import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BENCH_PAD, COURTYARD, canPlantCourtyard, courtyardPathOutline, courtyardTreesForRendering, type CourtyardPath } from './CourtyardLayout';
import { createGreenery } from './Greenery';

/** Approved B3 planting and furniture, assembled from the shared spatial plan. */
export function createCourtyardLandscape():{group:THREE.Group;update:(t:number)=>void}{
  const group=new THREE.Group();group.name='B3 / urządzone podwórko';
  const palette=new Map<number,THREE.MeshStandardMaterial>();
  const material=(color:number)=>{
    if(!palette.has(color))palette.set(color,new THREE.MeshStandardMaterial({color,roughness:.94}));
    return palette.get(color)!;
  };
  const batches=new Map<number,THREE.Matrix4[]>(),dummy=new THREE.Object3D();
  const box=(color:number,x:number,y:number,z:number,w:number,h:number,d:number,rotation=0)=>{
    dummy.position.set(x,y,z);dummy.rotation.set(0,rotation,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    const matrix=dummy.matrix.clone(),list=batches.get(color)??[];list.push(matrix);batches.set(color,list);return matrix;
  };
  const b=COURTYARD.bounds,width=b.maxX-b.minX,depth=b.maxZ-b.minZ;
  const base=new THREE.Mesh(new RoundedBoxGeometry(width,.6,depth,2,.14),material(0xb9ae8d));
  base.position.set((b.minX+b.maxX)/2,-.32,(b.minZ+b.maxZ)/2);base.receiveShadow=true;group.add(base);
  const grassGeometry=new THREE.PlaneGeometry(width,depth,72,60);grassGeometry.rotateX(-Math.PI/2);
  const positions=grassGeometry.getAttribute('position'),colors:number[]=[],color=new THREE.Color();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    const noise=Math.sin(x*.42+Math.sin(z*.3))*Math.cos(z*.31+x*.15);
    color.setHex(0x84944f).multiplyScalar(.92+noise*.13);colors.push(color.r,color.g,color.b);
  }
  grassGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const grass=new THREE.Mesh(grassGeometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
  grass.position.y=.001;grass.receiveShadow=true;group.add(grass);

  const roundedLoop=(hx:number,hz:number,r:number)=>{
    const path=new THREE.Shape();
    path.moveTo(-hx+r,-hz);path.lineTo(hx-r,-hz);path.quadraticCurveTo(hx,-hz,hx,-hz+r);
    path.lineTo(hx,hz-r);path.quadraticCurveTo(hx,hz,hx-r,hz);
    path.lineTo(-hx+r,hz);path.quadraticCurveTo(-hx,hz,-hx,hz-r);
    path.lineTo(-hx,-hz+r);path.quadraticCurveTo(-hx,-hz,-hx+r,-hz);
    path.closePath();return path;
  };
  const ring=(outerX:number,outerZ:number,outerR:number,innerX:number,innerZ:number,innerR:number,y:number,finish:number)=>{
    const shape=roundedLoop(outerX,outerZ,outerR);
    shape.holes.push(new THREE.Path(roundedLoop(innerX,innerZ,innerR).getPoints(12)));
    const geometry=new THREE.ShapeGeometry(shape,12);geometry.rotateX(-Math.PI/2);
    const mesh=new THREE.Mesh(geometry,material(finish));mesh.position.y=y;mesh.receiveShadow=true;group.add(mesh);
  };
  const road=COURTYARD.road,half=road.width/2;
  ring(road.x+half,road.z+half,road.radius+half,road.x-half,road.z-half,road.radius-half,.025,0x747b78);
  ring(road.x+half+.14,road.z+half+.14,road.radius+half+.14,road.x+half-.02,road.z+half-.02,road.radius+half-.02,.13,0xe3dbc6);
  ring(road.x-half+.03,road.z-half+.03,Math.max(.1,road.radius-half+.03),road.x-half-.12,road.z-half-.12,Math.max(.1,road.radius-half-.12),.12,0xe3dbc6);
  // White road markers are sparse and remain subordinate to the housing and gardens.
  for(let x=-road.x+8;x<road.x-5;x+=6)for(const z of [-road.z,road.z])box(0xd7d4bc,x,.032,z,2,.01,.1);
  for(let z=-road.z+8;z<road.z-5;z+=6)if(Math.abs(z+7)>2)for(const x of [-road.x,road.x])box(0xd7d4bc,x,.032,z,.1,.01,2);
  // One real street connection; the pavement stays a raised pedestrian-priority crossing.
  const entry=COURTYARD.roadEntry;
  box(0x747b78,entry.x,.0125,(entry.fromZ+entry.toZ)/2,entry.width,.025,entry.toZ-entry.fromZ);
  const walkZ=road.z+half+.5;
  box(0xc8c3ac,entry.x,.08,walkZ,entry.width,.12,1.2);
  const ramp=(z0:number,z1:number,y0:number,y1:number)=>{
    const x0=entry.x-entry.width/2,x1=entry.x+entry.width/2;
    const positions=new Float32Array([x0,y0,z0,x0,y1,z1,x1,y1,z1,x0,y0,z0,x1,y1,z1,x1,y0,z0]);
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material(0x747b78));mesh.receiveShadow=true;group.add(mesh);
  };
  ramp(walkZ-1.4,walkZ-.6,.025,.14);ramp(walkZ+.6,walkZ+1.4,.14,.025);

  const surface=(path:CourtyardPath)=>{
    const outline=courtyardPathOutline(path);
    const shape=new THREE.Shape(outline.outer.map(([x,z])=>new THREE.Vector2(x,-z)));
    for(const hole of outline.holes)shape.holes.push(new THREE.Path(hole.map(([x,z])=>new THREE.Vector2(x,-z))));
    const outer=path.surface==='outer-walk';
    const elevation=outer?.115:.045;
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:elevation-.005,bevelEnabled:false,steps:1,curveSegments:1});geometry.rotateX(-Math.PI/2);
    const mesh=new THREE.Mesh(geometry,material(outer?0xc8c3ac:0xd5cbb0));mesh.position.y=.005;mesh.receiveShadow=true;group.add(mesh);
  };
  for(const path of COURTYARD.paths){
    if('crossing' in path&&path.crossing)continue;
    surface(path);
  }
  // Crossings connect the principal pedestrian spine to the outside pavement.
  for(const sign of [-1,1])for(let i=0;i<7;i++)box(0xe5dfc9,sign*(road.x-half+.4+i*.8),.042,-7,.43,.018,1.55);
  for(const sign of [-1,1])box(0xd5cbb0,sign*(road.x-half-.2),.04,-7,.5,.08,1.6);

  group.userData.parking=COURTYARD.parking;
  for(const parking of COURTYARD.parking){
    box(0x8c8c7d,parking.x,.025,parking.z,parking.width,.05,parking.depth,parking.rotation);
    const cos=Math.cos(parking.rotation),sin=Math.sin(parking.rotation);
    for(let i=0;i<=parking.count;i++){
      const local=-parking.width/2+i*parking.width/parking.count;
      box(0xe7dfc7,parking.x+cos*local,.058,parking.z-sin*local,.075,.012,parking.depth-.1,parking.rotation);
    }
  }
  for(const bed of COURTYARD.beds){
    const soil=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.08,40),material(0x7a7454));
    soil.scale.set(bed.rx,1,bed.rz);soil.position.set(bed.x,.047,bed.z);soil.receiveShadow=true;group.add(soil);
    const edge=new THREE.Mesh(new THREE.TorusGeometry(1,.035,5,48),material(0xbdb08c));
    edge.rotation.x=-Math.PI/2;edge.scale.set(bed.rx,bed.rz,1);edge.position.set(bed.x,.095,bed.z);group.add(edge);
  }
  group.userData.benches=COURTYARD.benches;
  for(const bench of COURTYARD.benches){
    const local=(color:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const cos=Math.cos(bench.rotation),sin=Math.sin(bench.rotation);
      box(color,bench.x+cos*x+sin*z,y,bench.z-sin*x+cos*z,w,h,d,bench.rotation);
    };
    local(0xd5cbb0,0,.025,0,BENCH_PAD.width,.05,BENCH_PAD.depth);
    for(let i=0;i<4;i++){
      local(0x987650,0,.49,-.2+i*.12,1.65,.065,.105);
      local(0x987650,0,.75+i*.105,.22,1.65,.095,.06);
    }
    for(const x of [-.61,.61])local(0x45594d,x,.28,0,.065,.5,.45);
    local(0x45594d,1.03,.34,.16,.25,.64,.27);
  }
  // Vehicles use the same metre as people and doorways: 4.3 m long, 1.95 m incl. tyres.
  group.userData.cars=[];
  const wheelMatrices:THREE.Matrix4[]=[];
  const paint=[0x8b9ca0,0xc4b78c,0x8a5444,0x75816b,0xb1b8aa,0xb6a9a0];
  const parkedCars=COURTYARD.carSlots.filter((_,index)=>index%2===0).slice(0,8);
  for(const [index,slot]of parkedCars.entries()){
    const cos=Math.cos(slot.rotation),sin=Math.sin(slot.rotation);
    const carBounds=new THREE.Box3();
    const local=(color:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const matrix=box(color,slot.x+cos*x+sin*z,y,slot.z-sin*x+cos*z,w,h,d,slot.rotation);
      carBounds.union(new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5)).applyMatrix4(matrix));
    };
    local(paint[index%paint.length],0,.58,0,1.8,.55,4.3);
    local(0x4b6465,0,1.04,-.1,1.55,.48,2.2);
    local(paint[index%paint.length],0,1.34,-.1,1.58,.15,2.22);
    for(const x of [-.74,.74])local(paint[index%paint.length],x,1.03,-.1,.08,.52,2.22);
    for(const x of [-.6,.6]){
      local(0xeee5c7,x,.6,2.17,.32,.17,.03);
      local(0x9d6253,x,.6,-2.17,.32,.17,.03);
    }
    for(const x of [-.86,.86])for(const z of [-1.35,1.35]){
      dummy.position.set(slot.x+cos*x+sin*z,.37,slot.z-sin*x+cos*z);dummy.rotation.set(0,slot.rotation,Math.PI/2);dummy.scale.set(.31,.18,.31);dummy.updateMatrix();const matrix=dummy.matrix.clone();wheelMatrices.push(matrix);
      carBounds.union(new THREE.Box3(new THREE.Vector3(-1,-.5,-1),new THREE.Vector3(1,.5,1)).applyMatrix4(matrix));
    }
    group.userData.cars.push({id:slot.id,x:slot.x,z:slot.z,rotation:slot.rotation,width:1.95,depth:4.37,height:1.415,bounds:{min:carBounds.min.toArray(),max:carBounds.max.toArray()}});
  }
  const wheelGeometry=new THREE.CylinderGeometry(1,1,1,12);
  const wheels=new THREE.InstancedMesh(wheelGeometry,material(0x444b45),wheelMatrices.length);
  wheelMatrices.forEach((matrix,i)=>wheels.setMatrixAt(i,matrix));wheels.castShadow=wheels.receiveShadow=true;group.add(wheels);
  const unit=new RoundedBoxGeometry(1,1,1,2,.025);
  for(const [finish,matrices]of batches){
    const mesh=new THREE.InstancedMesh(unit,material(finish),matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  const greenery=createGreenery({
    trees:courtyardTreesForRendering(),clusters:COURTYARD.plantClusters,patchCentres:COURTYARD.flowerPatches,
    hedges:COURTYARD.hedges,canPlant:canPlantCourtyard,
  });
  group.add(greenery.group);group.userData.planting=greenery.group.userData.planting;
  return {group,update:greenery.update};
}
