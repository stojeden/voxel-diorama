import {getFamilyPlan} from './BuildingFamily';
import {getRibbonPlan,type RibbonDefinition} from './RibbonBuilding';
import {BLOCK_21} from './Block21';
import {SHOP} from './ShopLayout';
import {pavingNetwork} from './QuarterPaving';
import {type QuarterBuilding,type QuarterEntrance,type QuarterFootprint,type QuarterPath,type QuarterParking,type QuarterBench,quarterRect,transformQuarterPoint} from './QuarterLayout';
import {distanceToPolygon,type CourtyardPoint} from './CourtyardLayout';

/** Rebase only; the approved world coordinates are not rearranged to fit this study. */
export const SUNNY_QUARTER_ORIGIN={x:-180,z:-90} as const;
export const BLOCK_18:RibbonDefinition={spine:[[0,0],[32,0]],floors:12,thickness:9,stairsPerSegment:[3]};
export const BLOCK_27:RibbonDefinition={spine:[[0,0],[48,0]],floors:12,thickness:9,stairsPerSegment:[5]};
export const BLOCK_24:RibbonDefinition={spine:[[0,0],[40,0]],floors:12,thickness:9,stairsPerSegment:[4]};
/** Reverse the approved spine and rotate, rather than reflecting or scaling the building.
 * This preserves its geography while placing the actual entrances on the south facade. */
export const BLOCK_7:RibbonDefinition={spine:[[0,0],[26,2],[49,-7],[72,1],[96,1]],floors:12,thickness:9,stairsPerSegment:[2,2,2,2]};
export const BLOCK_14:RibbonDefinition={spine:[[0,0],[24,0],[47,7],[70,-1],[96,1]],floors:12,thickness:9,stairsPerSegment:[2,2,2,2]};
const buildings:QuarterBuilding[]=[
  {id:'21',kind:'ribbon',variant:BLOCK_21,x:-46,z:-19,rotation:0},
  {id:'17',kind:'family',variant:{variant:'corner',floors:5},x:-33,z:32.5,rotation:Math.PI},
  {id:'18',kind:'ribbon',variant:BLOCK_18,x:26,z:27,rotation:Math.PI},
  {id:'22',kind:'ribbon',variant:BLOCK_18,x:135,z:-2,rotation:Math.PI/2},
  {id:'12',kind:'ribbon',variant:BLOCK_18,x:-71,z:63,rotation:0},
  {id:'27',kind:'ribbon',variant:BLOCK_27,x:94,z:27,rotation:Math.PI},
  {id:'8',kind:'family',variant:{variant:'long',floors:12},x:-47.5,z:134,rotation:Math.PI/2},
  {id:'9',kind:'ribbon',variant:BLOCK_18,x:-17,z:120,rotation:0},
  {id:'10',kind:'family',variant:{variant:'long',floors:12},x:44.5,z:103,rotation:-Math.PI/2},
  {id:'11',kind:'family',variant:{variant:'corner',floors:12},x:78,z:108,rotation:0},
  {id:'7',kind:'ribbon',variant:BLOCK_7,x:130,z:159,rotation:Math.PI},
  {id:'14',kind:'ribbon',variant:BLOCK_14,x:216,z:74,rotation:0},
  // Five metres south retains a planted verge to the road after the quarter-turn.
  {id:'19',kind:'family',variant:{variant:'long',floors:12},x:222.5,z:37,rotation:Math.PI/2},
  {id:'20',kind:'ribbon',variant:BLOCK_18,x:259,z:30,rotation:0},
  {id:'13',kind:'ribbon',variant:BLOCK_18,x:241,z:192,rotation:Math.PI},
  {id:'15',kind:'family',variant:{variant:'long',floors:12},x:287,z:192.5,rotation:Math.PI},
  {id:'24',kind:'ribbon',variant:BLOCK_24,x:280,z:115,rotation:Math.PI},
  {id:'16',kind:'ribbon',variant:BLOCK_18,x:236,z:152,rotation:Math.PI},
  {id:'23',kind:'ribbon',variant:BLOCK_18,x:300,z:152,rotation:Math.PI},
  {id:'4',kind:'family',variant:{variant:'corner',floors:12},x:17,z:208,rotation:Math.PI/2},
  {id:'5',kind:'ribbon',variant:BLOCK_18,x:76,z:195,rotation:0},
  {id:'6',kind:'family',variant:{variant:'long',floors:5},x:133,z:193.5,rotation:0},
  {id:'1',kind:'ribbon',variant:BLOCK_24,x:45,z:225,rotation:Math.PI},
  {id:'2',kind:'ribbon',variant:BLOCK_18,x:96,z:225,rotation:Math.PI},
  {id:'3',kind:'family',variant:{variant:'corner',floors:5},x:145,z:233,rotation:Math.PI},
  {id:'25',kind:'ribbon',variant:BLOCK_27,x:379,z:167,rotation:Math.PI},
  {id:'26',kind:'ribbon',variant:BLOCK_27,x:331,z:112,rotation:0},
];
const bounds={minX:-80,maxX:610,minZ:-150,maxZ:310};
const shop={x:110.5,z:66.55,rotation:0};
const playgrounds=[{id:'estate-playground',x:25,z:68,width:36,depth:18,rotation:0}];

export function getSunnyQuarterEntrances():QuarterEntrance[]{
  const entries=buildings.flatMap(building=>{
    const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
    return plan.entrances.map((entry,index)=>{
      const [x,z]=transformQuarterPoint([entry.x,entry.z],building);
      return {id:`${building.id}/entry-${index}`,buildingId:building.id,x,z,normal:transformQuarterPoint(entry.normal,{...building,x:0,z:0})};
    });
  });
  const [x,z]=transformQuarterPoint([SHOP.door.x,SHOP.door.z],shop);
  entries.push({id:'grocery/entry',buildingId:'grocery',x,z,normal:[0,1]});
  return entries;
}
export function getSunnyQuarterFootprints():QuarterFootprint[]{
  const footprints:QuarterFootprint[]=buildings.map(building=>{
    const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
    return {id:building.id,kind:'building',points:plan.outline.map(point=>transformQuarterPoint(point,building))};
  });
  footprints.push({id:'grocery',kind:'shop',points:quarterRect(SHOP.center.x,SHOP.center.z+.45,SHOP.width+.8,SHOP.depth+1.7).map(p=>transformQuarterPoint(p,shop))});
  return footprints;
}

// Approved U4 routes clipped to this viewport: no internal bus route or new rear street.
const roads:QuarterPath[]=[
  {id:'south-cross',width:6,points:[[-60,45],[325,45]]},
  // Approved local detour around 12, not a relocation of the residential slab.
  {id:'west-collector',width:5.5,points:[[-60,145],[-60,85],[-75,85],[-75,45],[-60,45],[-60,3]]},
  {id:'south-access',width:5.5,points:[[-60,3],[190,3]]},
  {id:'estate-spine',width:7,points:[[190,3],[190,255]]},
  {id:'west-central',width:5.5,points:[[-60,85],[190,85]]},
  // The western approach stays put; its eastern connector was accepted4m south.
  {id:'west-middle',width:6,points:[[-60,145],[190,145]]},
  {id:'east-central',width:6,points:[[190,141],[325,141]]},
  {id:'east-middle',width:5.5,points:[[190,95],[325,95]]},
  {id:'east-collector',width:6,points:[[325,3],[325,255]]},
  {id:'east-north',width:5.5,points:[[190,178],[325,178]]},
  {id:'west-north',width:5.5,points:[[15,212],[190,212]]},
  // The old X15 entry crossed block1; the gap between1 and2 is clear.
  {id:'west-entry',width:5.5,points:[[53,212],[53,255]]},
  {id:'sloneczna',width:8,points:[[bounds.minX,255],[bounds.maxX,255]]},
  {id:'rtv-connector',width:6,points:[[325,145],[428,145]]},
  {id:'12-access',width:3.5,points:[[-33,85],[-33,63]]},
  // Small service accesses, not new estate streets or a bus route.
  {id:'shop-delivery-access',width:3.5,points:[[119,85],[119,69]]},
  {id:'shop-parking-aisle',width:5,points:[[119,81],[133,81]]},
];
const parking:QuarterParking[]=[
  {id:'north-west-parking',x:-40,z:50.5,width:20,depth:5,rotation:0,count:8},
  {id:'north-east-parking',x:8,z:50.5,width:20,depth:5,rotation:0,count:8},
  {id:'north-27-west-parking',x:50,z:50.5,width:12.5,depth:5,rotation:0,count:5},
  {id:'north-27-east-parking',x:80,z:50.5,width:30,depth:5,rotation:0,count:12},
  {id:'shop-parking',x:128,z:76,width:10,depth:5,rotation:0,count:4},
  {id:'22-parking',x:135,z:8.25,width:20,depth:5,rotation:0,count:8},
  {id:'middle-8-parking',x:-40,z:139.5,width:20,depth:5,rotation:0,count:8},
  {id:'middle-9-parking',x:8,z:139.5,width:20,depth:5,rotation:0,count:8},
  {id:'middle-11-parking',x:118,z:139.5,width:20,depth:5,rotation:0,count:8},
  // Mature crowns shade the bays; grounded trunks remain outside the reserve.
  {id:'north-19-parking',x:235.5,z:50.5,width:20,depth:5,rotation:0,count:8},
  {id:'north-20-parking',x:287.5,z:50.5,width:20,depth:5,rotation:0,count:8},
  {id:'upper-13-parking',x:225,z:172.75,width:20,depth:5,rotation:0,count:8},
  {id:'upper-15-parking',x:275,z:172.75,width:20,depth:5,rotation:0,count:8},
  {id:'24-west-parking',x:242,z:100.25,width:20,depth:5,rotation:0,count:8},
  {id:'24-east-parking',x:270,z:100.25,width:20,depth:5,rotation:0,count:8},
  {id:'16-parking',x:220,z:135.5,width:20,depth:5,rotation:0,count:8},
  {id:'23-parking',x:284,z:135.5,width:20,depth:5,rotation:0,count:8},
  {id:'4-5-parking',x:53,z:206.75,width:20,depth:5,rotation:0,count:8},
  {id:'5-6-parking',x:120,z:206.75,width:20,depth:5,rotation:0,count:8},
  {id:'1-parking',x:25,z:248.5,width:20,depth:5,rotation:0,count:8},
  {id:'2-parking',x:80,z:248.5,width:20,depth:5,rotation:0,count:8},
  {id:'3-parking',x:140,z:248.5,width:20,depth:5,rotation:0,count:8},
  {id:'25-parking',x:355,z:150.5,width:30,depth:5,rotation:0,count:12},
  {id:'26-parking',x:355,z:139.5,width:30,depth:5,rotation:0,count:12},
];
const paths:QuarterPath[]=[
  {id:'21-front',width:2,points:[[-51,-2],[126,-2]]},
  {id:'north-front',width:2,points:[[-55,39],[313,39]]},
  {id:'courtyard-link',width:2,points:[[-28,-2],[-28,39]]},
  {id:'garden-walk',width:1.8,points:[[-28,18],[35,18],[35,39]]},
  {id:'27-garden-front',width:1.8,points:[[35,18],[35,16],[99,16],[99,39]]},
  {id:'17-front',width:1.8,points:[[-49,17],[-49,24],[-28,24]]},
  {id:'meadow-walk',width:1.6,points:[[55,-2],[65,-23],[71,-45],[84,-62]]},
  {id:'shop-walk',width:1.8,points:[[35,39],[60,39],[60,79],[113.6,79]]},
  // Turn before crossing the road: X143 would run through the existing parking bays.
  {id:'22-front',width:1.8,points:[[126,-2],[126,-39],[143,-39],[143,-.5],[147,-.5],[147,13]]},
  {id:'22-parking-walk',width:1.8,points:[[121,13],[153,13]]},
  {id:'22-garden-walk',width:1.8,points:[[153,13],[153,24],[135,24]]},
  {id:'12-front',width:1.8,points:[[-28,55],[-28,76],[-70,76]]},
  // One promenade, not two parallel strips separated by a narrow lawn.
  {id:'middle-front',width:2,points:[[-38,133],[153,133]]},
  ...[-40,8,118].map((x,i)=>({id:`middle-parking-access-${i}`,width:1.8,points:(i===0?[[-38,133],[-40,133],[-40,137]]:[[x,133],[x,137]]) as CourtyardPoint[]})),
  {id:'middle-link',width:2,points:[[-28,76],[-28,133]]},
  {id:'middle-garden-walk',width:1.8,points:[[-28,101],[70,101],[70,133]]},
  {id:'10-front',width:1.8,points:[[35,101],[35,133]]},
  {id:'11-corner-garden',width:1.8,points:[[70,116],[94,116],[94,127],[70,127]]},
  {id:'8-front',width:1.8,points:[[-28,101],[-37.5,101],[-37.5,133]]},
  // Existing parking walk is the southern approach; the loop stays outside the sand.
  {id:'playground-west-walk',width:1.8,points:[[4,55],[4,79],[60,79]]},
  {id:'playground-east-walk',width:1.8,points:[[46,55],[46,79]]},
  {id:'playground-west-entry',width:1.8,points:[[4,68],[7,68]]},
  {id:'playground-east-entry',width:1.8,points:[[46,68],[43,68]]},
  {id:'playground-inside-walk',width:1.2,points:[[43,68],[39,68],[39,73.5],[41.6,73.5]]},
  {id:'7-front',width:2,points:[[28,150],[145,150]]},
  {id:'7-west-crossing-walk',width:2,points:[[28,133],[28,150]]},
  {id:'7-east-crossing-walk',width:2,points:[[145,133],[145,150]]},
  {id:'7-rear-garden-walk',width:1.8,points:[[28,150],[28,182],[145,182],[145,150]]},
  {id:'14-front',width:2,points:[[207,89],[319,89]]},
  {id:'14-west-connection',width:1.8,points:[[153,133],[180,133],[180,89],[207,89]]},
  {id:'14-rear-garden-walk',width:1.8,points:[[207,89],[207,59],[319,59],[319,89]]},
  ...[235.5,287.5].map((x,i)=>({id:`19-20-parking-access-${i}`,width:1.8,points:[[x,59],[x,53]] as CourtyardPoint[]})),
  {id:'19-20-parking-crossing-walk',width:1.8,points:[[260,39],[260,59]]},
  {id:'19-20-rear-garden-walk',width:1.8,points:[[205,39],[205,9.5],[238,9.5],[238,15],[313,15],[313,39]]},
  {id:'19-garden-front',width:1.8,points:[[235,9.5],[235,39]]},
  // Keep the western approach outside future16/23, rather than cutting their parcels.
  {id:'13-15-west-connection',width:1.8,points:[[180,133],[198,133],[198,182]]},
  {id:'13-15-front',width:1.8,points:[[198,182],[309,182]]},
  {id:'13-15-rear-garden',width:1.8,points:[[198,182],[201,182],[201,200],[309,200],[309,182]]},
  {id:'13-15-parking-back',width:1.8,points:[[207,169.35],[309,169.35]]},
  {id:'13-15-parking-west-link',width:1.8,points:[[207,169.35],[207,182]]},
  {id:'13-15-parking-east-link',width:1.8,points:[[309,169.35],[309,182]]},
  {id:'24-front',width:1.8,points:[[230,103.65],[294,103.65]]},
  {id:'24-rear-garden',width:1.8,points:[[230,89],[230,130],[294,130],[294,103.65]]},
  {id:'16-23-front',width:1.8,points:[[198,145.5],[309,145.5]]},
  {id:'16-23-parking-back',width:1.8,points:[[207,132.1],[309,132.1]]},
  {id:'16-23-parking-west-link',width:1.8,points:[[207,132.1],[207,145.5]]},
  {id:'16-23-parking-east-link',width:1.8,points:[[309,132.1],[309,145.5]]},
  {id:'16-23-garden-connection',width:1.8,points:[[247,130],[247,132.1]]},
  {id:'4-6-front',width:1.8,points:[[26,203.35],[180,203.35],[180,133]]},
  {id:'4-corner-garden',width:1.8,points:[[40,182],[40,203.35],[26,203.35],[26,190.5]]},
  {id:'4-6-garden-walk',width:1.8,points:[[40,182],[172,182],[172,203.35]]},
  {id:'1-2-front',width:1.8,points:[[9,217],[110,217],[110,245.1]]},
  {id:'1-3-parking-back',width:1.8,points:[[1,245.1],[160,245.1],[160,217],[180,217],[180,203.35]]},
  {id:'1-3-garden',width:1.8,points:[[9,238],[160,238]]},
  {id:'3-corner-side',width:1.8,points:[[130,218.5],[130,224]]},
  {id:'3-corner-garden',width:1.8,points:[[128,224],[154,224],[154,238]]},
  {id:'25-front',width:1.8,points:[[329.5,153.9],[386,153.9]]},
  {id:'26-front',width:1.8,points:[[329.5,136.1],[386,136.1]]},
  {id:'25-26-west-link',width:1.8,points:[[309,145.5],[309,153.9],[329.5,153.9]]},
  {id:'25-26-west-crossing',width:1.8,points:[[329.5,153.9],[329.5,136.1]]},
  {id:'25-26-east-crossing',width:1.8,points:[[386,153.9],[386,136.1]]},
  {id:'25-rear-garden',width:1.8,points:[[329.5,153.9],[329.5,184],[386,184],[386,153.9]]},
  {id:'26-rear-garden',width:1.8,points:[[329.5,136.1],[329.5,100],[386,100],[386,136.1]]},
];
for(const entry of getSunnyQuarterEntrances()){
  const start:CourtyardPoint=[entry.x+entry.normal[0]*.04,entry.z+entry.normal[1]*.04];
  const clear:CourtyardPoint=[entry.x+entry.normal[0]*1.5,entry.z+entry.normal[1]*1.5];
  const endZ=['1','2'].includes(entry.buildingId)?217:entry.buildingId==='3'?224:entry.buildingId==='25'?153.9:entry.buildingId==='26'?136.1:['5','6'].includes(entry.buildingId)?203.35:['16','23'].includes(entry.buildingId)?145.5:entry.buildingId==='24'?103.65:['13','15'].includes(entry.buildingId)?182:entry.buildingId==='14'?89:entry.buildingId==='7'?150:entry.buildingId==='21'?-2:entry.buildingId==='17'?24:entry.buildingId==='18'?18:entry.buildingId==='27'?16:entry.buildingId==='12'?76:entry.buildingId==='grocery'?79:entry.buildingId==='9'?133:entry.buildingId==='11'?116:39;
  const sideWalkX:Record<string,number>={'4':26,'8':-37.5,'10':35,'19':235,'22':143};
  const cornerSide=entry.buildingId==='3'&&entry.normal[0]>.9?130:entry.buildingId==='17'&&entry.normal[0]>.9?-49:entry.buildingId==='11'&&entry.normal[0]<-.9?94:undefined;
  const end:CourtyardPoint=cornerSide!==undefined?[cornerSide,clear[1]]:entry.buildingId in sideWalkX?[sideWalkX[entry.buildingId],clear[1]]:[clear[0],endZ];
  paths.push({id:entry.id,width:1.5,points:entry.buildingId==='grocery'?[start,[start[0],endZ]]:[start,clear,end]});
}
const benches:QuarterBench[]=[
  {id:'west-garden-seat',x:-20,z:19,rotation:0,pathId:'garden-walk'},
  {id:'east-garden-seat',x:31,z:19,rotation:0,pathId:'garden-walk'},
  {id:'meadow-seat',x:60,z:-35,rotation:0,pathId:'meadow-seat-walk'},
  {id:'shop-garden-seat',x:95,z:77.9,rotation:0,pathId:'shop-walk'},
  {id:'22-garden-seat',x:135,z:25.3,rotation:0,pathId:'22-garden-walk'},
  {id:'middle-west-seat',x:-20,z:102.3,rotation:0,pathId:'middle-garden-walk'},
  {id:'middle-east-seat',x:66,z:102.3,rotation:0,pathId:'middle-garden-walk'},
  {id:'playground-west-seat',x:2.4,z:65,rotation:-Math.PI/2,pathId:'playground-west-walk'},
  {id:'playground-west-seat-2',x:2.4,z:73,rotation:-Math.PI/2,pathId:'playground-west-walk'},
  {id:'playground-east-seat',x:47.6,z:68,rotation:Math.PI/2,pathId:'playground-east-walk'},
  {id:'playground-inside-seat',x:41.6,z:73.5,rotation:Math.PI/2,pathId:'playground-inside-walk'},
  {id:'7-rear-west-seat',x:55,z:183.3,rotation:0,pathId:'7-rear-garden-walk'},
  {id:'7-rear-east-seat',x:105,z:183.3,rotation:0,pathId:'7-rear-garden-walk'},
  {id:'14-rear-west-seat',x:239,z:57.7,rotation:Math.PI,pathId:'14-rear-garden-walk'},
  {id:'14-rear-east-seat',x:291,z:57.7,rotation:Math.PI,pathId:'14-rear-garden-walk'},
  {id:'19-rear-seat',x:231,z:8.2,rotation:Math.PI,pathId:'19-20-rear-garden-walk'},
  {id:'20-rear-seat',x:279,z:13.7,rotation:Math.PI,pathId:'19-20-rear-garden-walk'},
  {id:'13-15-rear-west-seat',x:247,z:198.7,rotation:Math.PI,pathId:'13-15-rear-garden'},
  {id:'13-15-rear-east-seat',x:303,z:198.7,rotation:Math.PI,pathId:'13-15-rear-garden'},
  {id:'24-rear-west-seat',x:255,z:128.7,rotation:Math.PI,pathId:'24-rear-garden'},
  {id:'24-rear-east-seat',x:275,z:128.7,rotation:Math.PI,pathId:'24-rear-garden'},
  {id:'4-6-west-garden-seat',x:62,z:183.3,rotation:0,pathId:'4-6-garden-walk'},
  {id:'4-6-east-garden-seat',x:151,z:183.3,rotation:0,pathId:'4-6-garden-walk'},
  {id:'1-3-west-seat',x:30,z:239.3,rotation:0,pathId:'1-3-garden'},
  {id:'1-3-east-seat',x:87,z:239.3,rotation:0,pathId:'1-3-garden'},
  {id:'25-rear-seat',x:354,z:182.7,rotation:Math.PI,pathId:'25-rear-garden'},
  {id:'26-rear-seat',x:354,z:101.3,rotation:0,pathId:'26-rear-garden'},
];
paths.push({id:'meadow-seat-walk',width:1.2,points:[[65+12.8*6/22,-35.8],[60,-35.8]]});
// Connect the north parking pavement to the estate without crossing through either block.
paths.push({id:'parking-walk',width:1.8,points:[[-28,39],[-28,55],[99,55]]});
const carSlots=parking.flatMap(row=>Array.from({length:row.count},(_,index)=>({
  id:`${row.id}/bay-${index}`,x:row.x-row.width/2+(index+.5)*row.width/row.count,z:row.z,rotation:Math.PI,
})));

const trees=[
  {x:-46,z:14,h:8,r:2},{x:-41,z:18,h:7.2,r:1.9},{x:-35,z:13,h:7.8,r:2},
  {x:-18,z:11,h:8,r:2.1},{x:-10,z:13,h:7.1,r:1.8},{x:4,z:12,h:7.8,r:2},
  {x:14,z:11,h:8.2,r:2.2},{x:24,z:12,h:7.3,r:1.8},{x:44,z:18,h:8.1,r:2.1},
  {x:38,z:25,h:7.6,r:2},{x:53,z:37,h:8.3,r:2.2},{x:-71,z:29,h:7.2,r:1.9},
  {x:-69,z:16,h:8.1,r:2},{x:-48,z:-34,h:8.4,r:2.1},{x:-32,z:-36,h:7.5,r:2},
  {x:-14,z:-34,h:8,r:2.1},{x:8,z:-35,h:7.2,r:1.9},{x:30,z:-36,h:8.2,r:2.2},
  {x:49,z:-38,h:7.7,r:2},{x:56,z:-49,h:7.3,r:1.9},{x:76,z:-29,h:8,r:2},
  {x:86,z:68,h:7.6,r:1.9},{x:96,z:65,h:8,r:2},{x:104,z:70,h:7.2,r:1.8},
  {x:146,z:64,h:8.1,r:2.1},{x:160,z:74,h:7.6,r:1.9},{x:174,z:64,h:8.3,r:2},
  {x:124,z:-36,h:7.8,r:2},{x:146,z:-34,h:7.2,r:1.9},{x:111,z:21,h:8,r:2.1},
  {x:164,z:18,h:7.5,r:1.9},{x:104,z:25,h:7.3,r:1.8},
  {x:-46,z:100,h:8,r:2.1},{x:-9,z:97,h:7.4,r:1.9},{x:7,z:98,h:8.2,r:2},
  {x:31,z:106,h:7.7,r:2},{x:48,z:96,h:8.3,r:2.1},{x:75,z:96,h:7.5,r:1.9},
  {x:111,z:98,h:8,r:2},{x:139,z:97,h:7.6,r:1.9},{x:160,z:112,h:8.2,r:2.1},
  {x:-7,z:66,h:7.5,r:1.9},{x:-9,z:78,h:8,r:2},
  {x:53,z:63,h:7.8,r:1.9},{x:53,z:73,h:7.3,r:1.8},
  {x:17,z:162,h:8,r:1.9},{x:157,z:163,h:7.7,r:1.8},
  {x:41,z:177,h:8.2,r:1.9},{x:68,z:179,h:7.8,r:1.8},
  {x:94,z:177,h:8,r:1.9},{x:121,z:176,h:7.5,r:1.8},
  {x:13,z:178,h:8.1,r:1.9},{x:151,z:187,h:7.6,r:1.8},
  {x:223,z:51,h:8,r:1.9},{x:248,z:50,h:7.8,r:1.8},
  {x:274,z:51,h:8.2,r:1.9},{x:304,z:52,h:7.6,r:1.8},
  {x:200,z:70,h:7.8,r:1.8},{x:200,z:108,h:8,r:1.9},
  {x:331,z:70,h:7.6,r:1.8},{x:331,z:85,h:8.1,r:1.9},
  {x:216,z:3,h:7.8,r:1.8},{x:250,z:9,h:8,r:1.9},
  {x:283,z:8,h:7.5,r:1.8},{x:308,z:23,h:7.9,r:1.9},
  {x:197,z:195,h:8,r:1.9},{x:252,z:193,h:8.2,r:1.9},{x:315,z:193,h:7.8,r:1.8},
  {x:249,z:166,h:8,r:1.9},{x:270,z:165,h:7.7,r:1.8},{x:310,z:163,h:8.1,r:1.9},
  {x:244,z:137,h:8,r:1.9},{x:260,z:137,h:7.9,r:1.8},
  {x:236,z:123,h:7.7,r:1.8},{x:284,z:123,h:8,r:1.8},
  {x:227,z:117,h:7.6,r:1.8},{x:297,z:127,h:7.8,r:1.8},
  {x:49,z:192,h:7.8,r:1.9},{x:66,z:195,h:8,r:1.8},
  {x:121,z:190,h:7.7,r:1.8},{x:163,z:194,h:8.1,r:1.9},
  {x:14,z:235,h:8,r:1.8},{x:40,z:235,h:8.1,r:1.8},
  {x:68,z:235,h:7.7,r:1.8},{x:92,z:235,h:8,r:1.8},{x:151,z:241,h:7.5,r:1.8},
  {x:339,z:179,h:8.1,r:1.8},{x:373,z:179,h:7.8,r:1.8},
  {x:339,z:94,h:7.7,r:1.8},{x:373,z:94,h:8,r:1.8},
];
const plantClusters:CourtyardPoint[]=[[-46,14],[-40,18],[-36,13],[-18,11],[-10,13],[4,12],[14,11],[24,12],[44,18],[38,25],[-71,29],[-69,16],[-48,-34],[-30,-36],[8,-35],[30,-36],[49,-38]];
const flowerPatches:CourtyardPoint[]=[[-18,21],[27,22],[-38,14],[15,13]];
plantClusters.push([86,68],[96,65],[104,70],[146,64],[160,74],[174,64],[124,-36],[146,-34],[111,21],[164,18],[104,25]);
flowerPatches.push([90,74],[104,75],[137,28]);
plantClusters.push([-46,100],[-9,97],[7,98],[31,106],[48,96],[75,96],[111,98],[139,97],[160,112]);
flowerPatches.push([-16,105],[65,105],[31,107]);
plantClusters.push([-7,66],[-9,78],[53,63],[53,73]);
plantClusters.push([17,162],[157,163],[41,177],[68,179],[94,177],[121,176],[13,178],[151,187]);
plantClusters.push([49,192],[66,195],[121,190],[163,194]);
plantClusters.push([14,235],[40,235],[68,235],[92,235],[151,241],[339,179],[373,179],[339,94],[373,94]);
flowerPatches.push([53,185.8],[107,185.8]);
plantClusters.push([223,51],[248,50],[274,51],[304,52],[200,70],[200,108],[331,70],[331,85]);
flowerPatches.push([239,55.2],[291,55.2]);
plantClusters.push([216,3],[250,9],[283,8],[308,23]);
plantClusters.push([197,195],[252,193],[315,193],[249,166],[270,165],[310,163]);
plantClusters.push([244,137],[260,137],[236,123],[284,123],[227,117],[297,127]);
flowerPatches.push([231,5.7],[279,11.2]);
const hedges:Array<readonly[number,number,number,number]>=[];
for(let x=-22;x<=-14;x+=1.2)hedges.push([x,22,.48,.4]);
for(let x=25;x<=33;x+=1.2)hedges.push([x,22,.48,.4]);

export const SUNNY_QUARTER={
  bounds,buildings,shop,roads,paths,parking,carSlots,benches,trees,plantClusters,flowerPatches,hedges,playgrounds,
  meadow:{minX:bounds.minX,maxX:bounds.maxX,minZ:bounds.minZ,maxZ:-37},
  crossings:[
    {x:-33,z:76,rotation:Math.PI/2,width:2,length:3.5},
    {x:-28,z:3,rotation:0,width:2,length:5.5},
    {x:-28,z:45,rotation:0,width:1.8,length:6},
    {x:60,z:45,rotation:0,width:1.8,length:6},
    {x:147,z:3,rotation:0,width:1.8,length:5.5},
    {x:-28,z:85,rotation:0,width:2,length:5.5},
    {x:28,z:145,rotation:0,width:2,length:6},
    {x:145,z:145,rotation:0,width:2,length:6},
    {x:180,z:145,rotation:0,width:1.8,length:6},
    {x:190,z:89,rotation:Math.PI/2,width:1.8,length:7},
    {x:190,z:39,rotation:Math.PI/2,width:2,length:7},
    {x:260,z:45,rotation:0,width:1.8,length:6},
    {x:190,z:133,rotation:Math.PI/2,width:1.8,length:7},
    {x:198,z:178,rotation:0,width:1.8,length:5.5},
    {x:207,z:178,rotation:0,width:1.8,length:5.5},
    {x:309,z:178,rotation:0,width:1.8,length:5.5},
    {x:230,z:95,rotation:0,width:1.8,length:5.5},
    {x:198,z:141,rotation:0,width:1.8,length:6},
    {x:207,z:141,rotation:0,width:1.8,length:6},
    {x:309,z:141,rotation:0,width:1.8,length:6},
    {x:53,z:217,rotation:Math.PI/2,width:1.8,length:5.5},
    {x:53,z:238,rotation:Math.PI/2,width:1.8,length:5.5},
    {x:53,z:245.1,rotation:Math.PI/2,width:1.8,length:5.5},
    {x:180,z:212,rotation:0,width:1.8,length:5.5},
    {x:325,z:153.9,rotation:Math.PI/2,width:1.8,length:6},
    {x:329.5,z:145,rotation:0,width:1.8,length:6},
    {x:386,z:145,rotation:0,width:1.8,length:6},
  ],
} as const;

const footprints=getSunnyQuarterFootprints();
const routeSurfaces=pavingNetwork([
  ...roads.map(p=>({...p,color:0})),
  ...paths.map(p=>({...p,color:p.id.startsWith('meadow-')?2:1})),
]);
const reserved=[...footprints.map(f=>f.points),...parking.map(p=>quarterRect(p.x,p.z,p.width,p.depth)),...benches.map(b=>quarterRect(b.x,b.z,2.6,2.6,b.rotation)),...playgrounds.map(p=>quarterRect(p.x,p.z,p.width,p.depth,p.rotation))];
/** Full reservation envelopes are shared with the renderer, not point-only exclusions. */
export function canPlantSunnyQuarter(x:number,z:number,radius:number):boolean{
  if(x-radius<bounds.minX+.3||x+radius>bounds.maxX-.3||z-radius<bounds.minZ+.3||z+radius>bounds.maxZ-.3)return false;
  if(reserved.some(p=>distanceToPolygon(x,z,p)<radius+.45))return false;
  if(routeSurfaces.some(p=>distanceToPolygon(x,z,p.points)<radius+(p.color===0?.35:.2)))return false;
  return true;
}
export function canPlaceSunnyQuarterTree(x:number,z:number,trunkRadius:number,crownRadius:number):boolean{
  return canPlantSunnyQuarter(x,z,trunkRadius)&&footprints.every(f=>distanceToPolygon(x,z,f.points)>crownRadius*1.65+1.35);
}
