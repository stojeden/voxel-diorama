import * as THREE from 'three';

/** One atlas per address, shared by every entrance plate; no stretched signage. */
export function createBuildingAddresses(address:number,entrances:readonly {x:number;z:number;normal:readonly [number,number]}[],mount?:{height:number;depth:number}){
  const group=new THREE.Group();group.name=`Adresy / Osiedle Słoneczne ${address}`;
  const cell=128,canvas=document.createElement('canvas');canvas.width=cell*entrances.length;canvas.height=64;
  const context=canvas.getContext('2d')!;context.fillStyle='#4b5650';context.fillRect(0,0,canvas.width,64);context.fillStyle='#f4e8c6';context.font='500 38px sans-serif';context.textAlign='center';context.textBaseline='middle';
  entrances.forEach((_,i)=>context.fillText(`${address} ${String.fromCharCode(65+i)}`,i*cell+cell/2,34));
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map,roughness:.86});
  entrances.forEach((e,i)=>{
    const geometry=new THREE.PlaneGeometry(.38,.19),uv=geometry.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/entrances.length);
    const plate=new THREE.Mesh(geometry,material);plate.name=`Adres / Osiedle Słoneczne ${address} ${String.fromCharCode(65+i)}`;
    if(mount){
      plate.position.set(e.x+e.normal[0]*mount.depth,mount.height,e.z+e.normal[1]*mount.depth);
    }else plate.position.set(e.x+e.normal[1]*.79+e.normal[0]*.18,2.12,e.z-e.normal[0]*.79+e.normal[1]*.18);
    plate.rotation.y=Math.atan2(e.normal[0],e.normal[1]);group.add(plate);
  });
  return group;
}
