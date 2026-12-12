import {anchorDoors,finishGroundFloor} from './RaisedGroundFloor';
import * as THREE from 'three';
import {getArtMaterials,type ArtFinish} from './ArtMaterials';

export type RibbonVariant='low'|'high';
type Point=readonly [number,number];
export interface RibbonDefinition {spine:readonly Point[];floors:number;thickness:number;stairsPerSegment?:readonly number[]}
export interface RibbonEdge {id:string;from:Point;to:Point;normal:Point;length:number;role:'front'|'rear'|'end';segment:number}
export interface RibbonEntrance {id:string;letter:string;edgeId:string;rearEdgeId:string;x:number;z:number;along:number;rearAlong:number;normal:Point}
export interface RibbonOpening {edgeId:string;along:number;y:number;width:number;height:number;kind:'window'|'loggia'|'stair';variant:number}
export interface RibbonPlan {variant:RibbonVariant;spine:readonly Point[];outline:readonly Point[];edges:RibbonEdge[];entrances:RibbonEntrance[];openings:RibbonOpening[];floors:number;height:number;thickness:number;bounds:{minX:number;maxX:number;minZ:number;maxZ:number}}
export interface RibbonPart {edgeId:string;purpose:'window'|'loggia'|'entry'|'stair'|'roof';finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number;rotation:number}
const planCache=new Map<string,RibbonPlan>();
function offsetSpine(spine:readonly Point[],distance:number):Point[]{
  const directions=spine.slice(1).map((p,i)=>{const a=spine[i],length=Math.hypot(p[0]-a[0],p[1]-a[1]);return [(p[0]-a[0])/length,(p[1]-a[1])/length] as Point;});
  return spine.map((p,i)=>{
    const a=directions[Math.max(0,i-1)],b=directions[Math.min(i,directions.length-1)];
    const nx=-a[1]-b[1],nz=a[0]+b[0],den=nx*(-b[1])+nz*b[0];
    return [p[0]+distance*nx/den,p[1]+distance*nz/den] as Point;
  });
}
function pointOn(edge:RibbonEdge,along:number,depth=0):Point{
  return [edge.from[0]+(edge.to[0]-edge.from[0])*along/edge.length+edge.normal[0]*depth,edge.from[1]+(edge.to[1]-edge.from[1])*along/edge.length+edge.normal[1]*depth];
}
export function getRibbonPlan(input:RibbonVariant|RibbonDefinition):RibbonPlan{
  const definition:RibbonDefinition=typeof input==='string'?{spine:input==='low'?[[0,0],[18,0],[35,7],[52,-1],[72,1]]:[[0,0],[24,0],[47,8],[70,-1],[96,1]],floors:input==='low'?5:11,thickness:9}:input;
  const key=JSON.stringify([definition.spine,definition.floors,definition.thickness,definition.stairsPerSegment]);
  const cached=planCache.get(key);if(cached)return cached;
  const {floors,thickness}=definition,spine:Point[]=definition.spine.map(p=>[p[0],p[1]]);
  if(!Number.isInteger(floors)||floors<1||floors>16||!Number.isFinite(thickness)||thickness<8||thickness>16||spine.length<2||spine.some(p=>!p.every(Number.isFinite)))throw new Error('Invalid ribbon dimensions');
  if(definition.stairsPerSegment&&(definition.stairsPerSegment.length!==spine.length-1||definition.stairsPerSegment.some(count=>!Number.isInteger(count)||count<1||count>26)))throw new Error('Invalid staircase counts');
  for(let i=1;i<spine.length;i++)if(spine[i][0]-spine[i-1][0]<14||Math.abs(spine[i][1]-spine[i-1][1])>spine[i][0]-spine[i-1][0])throw new Error('Ribbon segments must advance east at a shallow angle');
  const variant:RibbonVariant=floors<=5?'low':'high',height=floors*3,front=offsetSpine(spine,thickness/2),rear=offsetSpine(spine,-thickness/2),outline=[...rear,...front.slice().reverse()];
  const edges:RibbonEdge[]=[];
  const add=(id:string,a:Point,b:Point,normal:Point,role:RibbonEdge['role'],segment:number)=>edges.push({id,from:a,to:b,normal,length:Math.hypot(b[0]-a[0],b[1]-a[1]),role,segment});
  for(let i=0;i<spine.length-1;i++){
    const a=spine[i],b=spine[i+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]),n:Point=[-(b[1]-a[1])/length,(b[0]-a[0])/length];
    add(`front-${i}`,front[i],front[i+1],n,'front',i);add(`rear-${i}`,rear[i],rear[i+1],[-n[0],-n[1]],'rear',i);
  }
  const firstDx=spine[1][0]-spine[0][0],firstDz=spine[1][1]-spine[0][1],firstLength=Math.hypot(firstDx,firstDz);
  add('end-west',rear[0],front[0],[-firstDx/firstLength,-firstDz/firstLength],'end',-1);
  const last=spine.length-1,d=spine[last],p=spine[last-1],l=Math.hypot(d[0]-p[0],d[1]-p[1]);add('end-east',rear[last],front[last],[(d[0]-p[0])/l,(d[1]-p[1])/l],'end',last);
  const entrances:RibbonEntrance[]=[],openings:RibbonOpening[]=[];
  for(let segment=0;segment<spine.length-1;segment++){
    const a=spine[segment],b=spine[segment+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]),edge=edges.find(e=>e.id===`front-${segment}`)!,back=edges.find(e=>e.id===`rear-${segment}`)!,n=edge.normal,tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
    const project=(p:Point)=>(p[0]-a[0])*tx+(p[1]-a[1])*tz;
    const first=Math.max(project(edge.from),project(back.from))+4.5,last=Math.min(project(edge.to),project(back.to))-4.5;
    if(last<first)throw new Error('Ribbon segment has no room for an apartment staircase module');
    const count=definition.stairsPerSegment?.[segment]??(last-first>=9?2:1);
    if(count>1&&(last-first)/(count-1)<8.5)throw new Error('Ribbon staircase modules overlap');
    for(let j=0;j<count;j++){
      const u=count===1?(first+last)/2:first+(last-first)*j/(count-1),cx=a[0]+u*tx,cz=a[1]+u*tz,x=cx+n[0]*thickness/2,z=cz+n[1]*thickness/2,along=(x-edge.from[0])*tx+(z-edge.from[1])*tz,rx=cx-n[0]*thickness/2,rz=cz-n[1]*thickness/2,rearAlong=(rx-back.from[0])*tx+(rz-back.from[1])*tz;
      entrances.push({id:`stair-${segment}-${j}`,letter:String.fromCharCode(65+entrances.length),edgeId:edge.id,rearEdgeId:back.id,x,z,along,rearAlong,normal:n});
      for(let floor=0;floor<floors;floor++){
        for(const offset of [-3.55,-1.65,1.7,3.55]){
          const loggia=floor>0&&offset===-1.65;
          openings.push({edgeId:edge.id,along:along+offset,y:floor*3+(loggia?1.5:1.55),width:loggia?1.7:1.25,height:loggia?2.35:1.4,kind:loggia?'loggia':'window',variant:floor+j+segment});
          openings.push({edgeId:back.id,along:rearAlong+offset,y:floor*3+1.55,width:1.25,height:1.4,kind:'window',variant:floor+j+segment+1});
        }
        openings.push({edgeId:back.id,along:rearAlong,y:floor*3+2.05,width:.7,height:1.05,kind:'stair',variant:floor});
      }
    }
  }
  // Shorter low-rise segments still contain apartments between staircase modules.
  // Fill each remaining facade bay independently: mitres shorten the two sides
  // differently, so copying the front rhythm onto the rear would overrun joins.
  if(variant==='low')for(const edge of edges.filter(e=>e.role!=='end')){
    const occupied=openings.filter(o=>o.edgeId===edge.id).map(o=>[o.along-o.width/2-.27,o.along+o.width/2+.27]);
    if(edge.role==='front')for(const entry of entrances.filter(e=>e.edgeId===edge.id))occupied.push([entry.along-1.35,entry.along+1.35]);
    occupied.push([-.5,.3],[edge.length-.3,edge.length+.5]);
    occupied.sort((a,b)=>a[0]-b[0]);
    const merged:number[][]=[];
    for(const interval of occupied){const previous=merged[merged.length-1];if(previous&&interval[0]<=previous[1])previous[1]=Math.max(previous[1],interval[1]);else merged.push([...interval]);}
    for(let i=1;i<merged.length;i++){
      const start=merged[i-1][1],end=merged[i][0],count=Math.floor((end-start)/1.79);
      for(let j=0;j<count;j++){
        const along=start+(end-start)*(j+.5)/count;
        for(let floor=0;floor<floors;floor++)openings.push({edgeId:edge.id,along,y:floor*3+1.55,width:1.25,height:1.4,kind:'window',variant:floor+j+edge.segment});
      }
    }
  }
  for(const edge of edges.filter(e=>e.role==='end'))for(let floor=0;floor<floors;floor++)openings.push({edgeId:edge.id,along:edge.length*.5,y:floor*3+1.55,width:.85,height:1.25,kind:'window',variant:floor});
  const plan:RibbonPlan={variant,spine,outline,edges,entrances,openings,floors,height,thickness,bounds:{minX:Math.min(...outline.map(p=>p[0])),maxX:Math.max(...outline.map(p=>p[0])),minZ:Math.min(...outline.map(p=>p[1])),maxZ:Math.max(...outline.map(p=>p[1]))}};
  planCache.set(key,plan);return plan;
}

export function ribbonParts(plan:RibbonPlan):RibbonPart[]{
  const parts:RibbonPart[]=[];
  const add=(edge:RibbonEdge,purpose:RibbonPart['purpose'],finish:ArtFinish,u:number,y:number,depth:number,w:number,h:number,d:number)=>{const [x,z]=pointOn(edge,u,depth);parts.push({edgeId:edge.id,purpose,finish,x,y,z,w,h,d,rotation:-Math.atan2(edge.to[1]-edge.from[1],edge.to[0]-edge.from[0])});};
  for(const o of plan.openings){
    const edge=plan.edges.find(e=>e.id===o.edgeId)!,purpose=o.kind==='loggia'?'loggia':o.kind==='stair'?'stair':'window';
    if(o.kind==='loggia'){
      add(edge,purpose,'glass',o.along,o.y+.08,.14,1.5,2.12,.035);
      for(const dx of [-.79,.79])add(edge,purpose,'pale',o.along+dx,o.y+.04,.48,.12,2.35,.85);
      add(edge,purpose,'pale',o.along,o.y-1.06,.48,1.7,.14,.88);
      add(edge,purpose,o.variant%2?'olive':'ochre',o.along,o.y-.54,.9,1.5,.9,.1);
      add(edge,purpose,'steel',o.along,o.y-.0675,.925,1.58,.045,.06);
      if(o.variant%3===0){add(edge,purpose,'wood',o.along+.25,o.y+.03,.87,.55,.15,.22);add(edge,purpose,'green',o.along+.25,o.y+.18,.87,.57,.15,.25);}
    }else{
      add(edge,purpose,o.variant%3===0?'glassLight':'glass',o.along,o.y,.12,o.width,o.height,.035);
      for(const dx of [-o.width/2-.035,o.width/2+.035])add(edge,purpose,'frame',o.along+dx,o.y,.16,.07,o.height+.14,.09);
      for(const dy of [-o.height/2-.035,o.height/2+.035])add(edge,purpose,'frame',o.along,o.y+dy,.16,o.width+.14,.07,.09);
      add(edge,purpose,'frame',o.along+.13,o.y,.185,.045,o.height,.06);
      if(o.kind==='window'&&o.variant%4===0)add(edge,purpose,'curtain',o.along-o.width*.3,o.y,.145,o.width*.2,o.height-.1,.015);
    }
  }
  for(const entry of plan.entrances){
    const edge=plan.edges.find(e=>e.id===entry.edgeId)!,back=plan.edges.find(e=>e.id===entry.rearEdgeId)!;
    add(edge,'entry','olive',entry.along+.72,plan.height/2,.05,.3,plan.height-.6,.07);
    add(back,'stair','olive',entry.rearAlong,plan.height/2,.045,1.05,plan.height-.5,.07);
    add(edge,'entry','wood',entry.along,1.21,.13,1.12,2.42,.18);
    add(edge,'entry','glass',entry.along,1.45,.235,.8,1.3,.035);
    add(edge,'entry','steel',entry.along+.42,1.15,.29,.04,.3,.055);
    add(edge,'entry','concrete',entry.along,.08,.56,1.65,.16,.95);
    add(edge,'entry','olive',entry.along,2.65,.55,1.9,.12,1.25);
    add(edge,'entry','steel',entry.along+.79,1.5,.13,.16,.3,.08);
    const roof=plan.height+.225;
    add(edge,'roof','cream',entry.along,roof+.625,-plan.thickness/2,1.5,1.25,1.4);
    add(edge,'roof','olive',entry.along,roof+1.31,-plan.thickness/2,1.65,.12,1.55);
    for(const dx of [-2.2,-1.5])add(edge,'roof','concrete',entry.along+dx,roof+.325,-plan.thickness/2,.48,.65,.7);
  }
  return parts;
}

const unitBox=new THREE.BoxGeometry(1,1,1),geometryCache=new WeakMap<RibbonPlan,{body:THREE.BufferGeometry;plinth:THREE.BufferGeometry;roof:THREE.BufferGeometry}>();
export function offsetRibbonOutline(outline:readonly Point[],distance:number):Point[]{return outline.map((p,i)=>{const a=outline[(i+outline.length-1)%outline.length],b=outline[(i+1)%outline.length],al=Math.hypot(p[0]-a[0],p[1]-a[1]),bl=Math.hypot(b[0]-p[0],b[1]-p[1]),n1:Point=[(p[1]-a[1])/al,-(p[0]-a[0])/al],n2:Point=[(b[1]-p[1])/bl,-(b[0]-p[0])/bl],den=1+n1[0]*n2[0]+n1[1]*n2[1];return [p[0]+distance*(n1[0]+n2[0])/den,p[1]+distance*(n1[1]+n2[1])/den] as Point;});}
function extrude(plan:RibbonPlan,depth:number,bevel:number,offset=0){const shape=new THREE.Shape(offsetRibbonOutline(plan.outline,offset).map(([x,z])=>new THREE.Vector2(x,-z)));shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:1});geometry.rotateX(-Math.PI/2);return geometry;}
export function createRibbonBuilding(input:RibbonVariant|RibbonDefinition, rear?: (group:THREE.Group,plan:RibbonPlan)=>void, fit?:(group:THREE.Group,plan:RibbonPlan,parts:RibbonPart[])=>void,lift=0){
  const plan=getRibbonPlan(input),group=new THREE.Group(),m=getArtMaterials();group.name=`B3 / ribbon ${plan.variant}`;group.userData.plan=plan;
  if(!geometryCache.has(plan))geometryCache.set(plan,{body:extrude(plan,plan.height,.045),plinth:extrude(plan,.45,.035,.075),roof:extrude(plan,.18,.025)});
  const geometries=geometryCache.get(plan)!;
  for(const [name,geometry,finish,y]of [['continuous-body',geometries.body,'cream',0],['continuous-plinth',geometries.plinth,'concrete',0],['single-roof-cap',geometries.roof,'concrete',plan.height+.02]] as const){const mesh=new THREE.Mesh(geometry,m[finish]);mesh.name=name;mesh.position.y=y;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
  const fittings=ribbonParts(plan);anchorDoors(fittings,lift);
  if(fit){fit(group,plan,fittings);return finishGroundFloor(group,plan,lift);}
  const batches=new Map<ArtFinish,RibbonPart[]>(),dummy=new THREE.Object3D();
  rear?.(group,plan);
  for(const p of fittings){
    if(rear&&p.edgeId==='rear-0')continue;
    const list=batches.get(p.finish)??[];list.push(p);batches.set(p.finish,list);}
  for(const [finish,parts]of batches){const mesh=new THREE.InstancedMesh(unitBox,m[finish],parts.length);mesh.name=`ribbon fittings / ${finish}`;parts.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}
  return finishGroundFloor(group,plan,lift);
}
