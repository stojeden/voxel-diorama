import {expect,test} from 'vitest';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {createFilmPilot} from './FilmPilot';
import {createYardLife} from './SunnyYardLife';
import {createGardenWalk,walks} from './GardenWalk';

test('clock-driven walkers stay on the path through rain changes, seeks and midnight',()=>{
  const study=createSunnyQuarterStudy(false,createFilmPilot(true,true,true,true,true,true,true,true,true),true,true,true);
  const world=study.getWorldContract();
  const yard=createYardLife(study.group,world,true);
  for(const [clock,active] of [[28800,true],[28860,false],[43800,true],[65400,true],[86399,false],[0,false]] as const){
    yard.update(clock);
    expect(yard.actors.map(m=>m.visible)).toEqual([active,active]);
  }
  const {actor,dog,update}=createGardenWalk(study.group,world);
  const last=actor.position.clone(),paw=dog.position.clone();
  for(const hour of walks){
    let before=false;
    for(let i=-1000;i<=1000;i++){
      const t=hour+i/20;
      update(t,i<0?0:1);
      if(actor.visible!==dog.visible)throw new Error('Missing dog or walker');
      if(actor.visible){
        if(before&&(actor.position.distanceTo(last)>.07||dog.position.distanceTo(paw)>.24))throw new Error('Jump at '+t);
        if(i%4===0)for(const m of [actor,dog]){
          const {x,z}=m.position;
          if(!world.navigation.isWalkable(x,z,m===dog?.13:.28))throw new Error('Blocked at '+t+' '+m.name+' '+x+','+z);
        }
        last.copy(actor.position);paw.copy(dog.position);
      }
      before=actor.visible;
    }
    update(hour,0);
    expect(actor.visible).toBe(true);
    last.copy(actor.position);paw.copy(dog.position);
    update(0,0);
    expect(dog.visible).toBe(false);
    update(hour,1);
    expect(actor.position.equals(last)&&dog.position.equals(paw)).toBe(true);
  }
},15000);
