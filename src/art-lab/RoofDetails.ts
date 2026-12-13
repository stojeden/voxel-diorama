import type {FamilyPlan} from './BuildingFamily';
import type {RibbonPlan} from './RibbonBuilding';

type RoofBox=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,rotation?:number)=>void;

// Terminate the two existing ducts and the stair head of each entrance.
// Coordinates follow the same edge basis as familyParts and ribbonParts.
export function roofDetails(plan:FamilyPlan|RibbonPlan,address:string,box:RoofBox){
  const ribbon='spine' in plan;
  const depth=ribbon?plan.thickness/2:3.8;
  const head=ribbon?0:-3.75,headTop=plan.height+(ribbon?1.595:.955);
  const stackTop=plan.height+(ribbon?.875:.61);
  const metal=0x535658,zinc=0x938e82,shadow=0x333739;
  const seed=Number(address)||0;
  for(const [i,entry] of plan.entrances.entries()){
    const edge=plan.edges.find(e=>e.id===entry.edgeId)!;
    const tx=(edge.to[0]-edge.from[0])/edge.length,tz=(edge.to[1]-edge.from[1])/edge.length;
    const angle=-Math.atan2(tz,tx);
    const x=entry.x-entry.normal[0]*depth,z=entry.z-entry.normal[1]*depth;
    function put(u:number,y:number,v:number,w:number,h:number,d:number,tint:number){
      box(x+u*tx+entry.normal[0]*v,y,z+u*tz+entry.normal[1]*v,w,h,d,tint,angle);
    }
    const face=ribbon?.7:.55;
    put(head,headTop-.41,face+.015,.83,.33,.045,shadow);
    for(const dy of [-.08,.04])put(head,headTop-.41+dy,face+.05,.87,.036,.083,zinc);
    for(const [j,u] of (ribbon?[-2.2,-1.5]:[.25,1.05]).entries()){
      const high=(i+j+seed)%3===0;
      const h=high?.64:.23;
      put(u,stackTop+h/2,0,.4,h,.6,high?0x9c6a51:0xa59c89);
      put(u,stackTop+h+.093,0,.34,.186,.52,shadow);
      put(u,stackTop+h+.235,0,.58,.098,.78,metal);
    }
    // One communal TV aerial per building, anchored to a stair head.
    if(i!==seed%plan.entrances.length)continue;
    const mast=2.65+.24*(seed%4),top=headTop+mast;
    put(head,headTop+.11,0,.29,.22,.29,metal);
    put(head,headTop+mast/2,0,.07,mast,.07,metal);
    put(head,top-.62,0,.07,.07,1.37,zinc);
    put(head,top-.08,0,1.84,.06,.06,metal);
    for(let k=0;k<5;k++)put(head-.8+k*.4,top-.027,0,.045,.046,1.28-k*.17,zinc);
  }
}
