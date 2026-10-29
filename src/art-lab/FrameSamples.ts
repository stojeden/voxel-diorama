/** Bounded, local diagnostics. Frame intervals include vsync; CPU is submission, not GPU time. */
export class FrameSamples {
  private intervals:number[]=[];
  private cpu:number[]=[];
  private warmup=45;
  reset(){this.intervals=[];this.cpu=[];this.warmup=45;}
  add(interval:number,cpu:number){
    if(this.warmup>0){this.warmup--;return;}
    if(!Number.isFinite(interval)||!Number.isFinite(cpu)||interval<=0||cpu<0)return;
    this.intervals.push(interval);this.cpu.push(cpu);
    if(this.intervals.length>180){this.intervals.shift();this.cpu.shift();}
  }
  summary(){
    const percentile=(values:number[],p:number)=>{
      const sorted=[...values].sort((a,b)=>a-b);
      return sorted.length?sorted[Math.ceil(sorted.length*p)-1]:null;
    };
    return {samples:this.intervals.length,frameP50:percentile(this.intervals,.5),frameP95:percentile(this.intervals,.95),cpuP95:percentile(this.cpu,.95)};
  }
}
