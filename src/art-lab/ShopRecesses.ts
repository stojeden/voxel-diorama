import * as THREE from 'three';
import {SHOP_BOUNDS} from './ShopLayout';
import {PAVILION} from './PavilionStudy';
import {NIGHT_SHOP} from './NightShopStudy';
import {MARKET} from './Supermarket';
import {RAIL} from './RailStudy';

type Opening={side:boolean;u:number;y:number;w:number;h:number;face:number;inset:number};

// Shop shells already have openings. Read the actual installed glazing so the
// door, display, clinic and ticket window keep their individual proportions.
function displays(site:THREE.Object3D,name:string,front:number,right?:number){
  const mesh=site.getObjectByName(name) as THREE.InstancedMesh;
  const openings:Opening[]=[];
  if(!mesh)return openings;
  const m=new THREE.Matrix4();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    const a=m.elements,side=a[0]<a[10],face=side?right:front;
    if(face===undefined)continue;
    const u=side?a[14]:a[12],w=side?a[10]:a[0],y=a[13],h=a[5];
    // Skip full-height entrance doors and the fridge inside Ćma.
    if(y-h/2<.4||(site.name==='Sunny / service pavilion'&&h>2)||(side?a[12]:a[14])<=face)continue;
    openings.push({side,u,y,w,h,face,inset:site.userData.shop ? .12 : .145});
  }
  return openings;
}

// Work only on per-world instance matrices. Neither the box geometry nor
// palette, bounds of the shell, exterior sills or entrance thresholds change.
function refit(site:THREE.Object3D,openings:Opening[],glass:string){
  if(!openings.length)return;
  const m=new THREE.Matrix4();
  const adjust=(mesh:THREE.InstancedMesh,offset?:THREE.Vector3)=>{
    const detail=mesh.name.startsWith('Services / ')||mesh.name.startsWith('Industrial / ');
    const pane=mesh.name===glass;
    let changed=false;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const a=m.elements;
      const x=a[12]-(offset?.x??0),y=a[13]-(offset?.y??0),z=a[14]-(offset?.z??0);
      // The wooden display shelves and all their contents sit just behind the
      // glass. Move the entire set together, keeping the toy train intact.
      if(detail&&site.name==='Sunny / service pavilion'&&z>3.5&&z<4&&y<2.1){
        a[14]-=.16;
      }else{
        const o=openings.find(({side,u,y:cy,w,h,face})=>{
          const dz=(side?x:z)-face;
          return dz>0&&dz<.2&&Math.abs((side?z:x)-u)<w/2+.055&&Math.abs(y-cy)<h/2+.055;
        });
        if(!o)continue;
        const {side,u,w,h,inset,face}=o;
        const normal=side?12:14,along=side?14:12,width=side?10:0,depth=side?0:10;
        const du=(side?z:x)-u,dy=y-o.y;
        const moveTo=(d:number)=>{a[normal]+=face+d-(side?x:z);};
        if(pane)moveTo(-inset);
        else if(mesh.name==='Pawilon / privacy/box')moveTo(-inset+.027);
        else if(detail&&site.name==='Sunny / service pavilion'&&z>4.12){
          // Chalkboard and its lettering hang from the milk-bar window.
          a[14]-=.16;
        }else{
          // Only narrow rails, jambs and transoms occupy this envelope.
          // Pull the old surface-mounted trim inside the opening before
          // recessing it so its painted front is not buried in the wall.
          if(a[depth]>.16||Math.min(a[width],a[5])>.105)continue;
          if(Math.abs(du)>w/2-a[width]/2&&a[width]<.11){
            a[along]+=Math.sign(du)*(w/2-a[width]/2)-du;
          }
          if(Math.abs(dy)>h/2-a[5]/2&&a[5]<.11){
            a[13]+=Math.sign(dy)*(h/2-a[5]/2)-dy;
          }
          a[5]=Math.min(a[5],h);
          a[width]=Math.min(a[width],w);
          // Keep the transom paint slightly ahead of the vertical muntins.
          moveTo(-inset+.014+a[depth]/2+(a[5]<.11?.008:0));
        }
      }
      mesh.setMatrixAt(i,m);changed=true;
    }
    if(changed){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
      if(mesh.boundingBox)mesh.computeBoundingBox();
    }
  };
  site.traverse(o=>{
    if(o.name==='Pawilon / pharmacy cross')o.position.z-=.16;
    if(!(o instanceof THREE.InstancedMesh&&o.geometry instanceof THREE.BoxGeometry))return;
    if(site.name==='Sunny / municipal rail station'&&o.name!=='Rail / frame'&&!o.name.startsWith('Industrial / '))return;
    adjust(o);
  });
  // The original, unrotated grocery in the housing quarter has already
  // contributed its opaque frames to district-wide static box batches.
  if(site.name==='quarter-grocery'&&site.parent)for(const o of site.parent.children){
    if(o instanceof THREE.InstancedMesh&&o.name.startsWith('quarter / static boxes / '))adjust(o,site.position);
  }
}

export function recessShopWindows(root:THREE.Group){
  for(const [name,glass,front,right] of [
    ['Sunny / service pavilion','Pawilon / clear/box',PAVILION.front],
    ['B3 / ĆMA do osadzenia','ĆMA / clear/box',NIGHT_SHOP.front,NIGHT_SHOP.width/2],
    ['Sunny / supermarket','Market / glazing',MARKET.front],
    ['Sunny / grocery 06–23','shop / clearGlass',SHOP_BOUNDS.maxZ,SHOP_BOUNDS.maxX],
    ['quarter-grocery','shop / clearGlass',SHOP_BOUNDS.maxZ,SHOP_BOUNDS.maxX],
  ] as const){
    const site=root.getObjectByName(name);
    if(site)refit(site,displays(site,glass,front,right),glass);
  }
  // The ticket office has a single transparent mesh, not an instance.
  const station=root.getObjectByName('Sunny / municipal rail station');
  const office=station?.getObjectByName('B3 / przystanek kolejki do osadzenia');
  const face=RAIL.office.z+RAIL.office.d/2;
  const ticket=office?.children.find(o=>o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&
    o.geometry instanceof THREE.BoxGeometry&&o.material.transparent&&o.position.z>face);
  if(station&&ticket instanceof THREE.Mesh){
    const {width:w,height:h}=ticket.geometry.parameters;
    const inset=.135;
    refit(station,[{side:false,u:ticket.position.x,y:ticket.position.y,w,h,face,inset}],'');
    ticket.position.z=face-inset;
  }
}
