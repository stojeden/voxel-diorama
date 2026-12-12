export interface QuarterBenchPart {
  role:'seat'|'back'|'leg'|'upright'|'frame'|'bin';
  finish:number;x:number;y:number;z:number;w:number;h:number;d:number;
}
/** Local metre-scale parts, consumed directly by the quarter's static batches. */
export function quarterBenchParts():QuarterBenchPart[]{
  const parts:QuarterBenchPart[]=[];
  const add=(role:QuarterBenchPart['role'],finish:number,x:number,y:number,z:number,w:number,h:number,d:number)=>parts.push({role,finish,x,y,z,w,h,d});
  for(let i=0;i<4;i++){
    add('seat',0x987650,0,.49,-.2+i*.12,1.65,.065,.105);
    add('back',0x987650,0,.75+i*.105,.22,1.65,.095,.06);
  }
  for(const x of [-.61,.61]){
    add('leg',0x45594d,x,.28,0,.065,.5,.45);
  }
  benchFrameParts(0,0,[-.61,.61],.49-.065/2,.22,1.13).forEach((p,i)=>parts.push({...p,finish:0x45594d,role:i%2===0?'upright':'frame'}));
  add('bin',0x45594d,1.03,.36,.16,.25,.64,.27);
  return parts;
}
import {benchFrameParts} from './BenchFrame';

