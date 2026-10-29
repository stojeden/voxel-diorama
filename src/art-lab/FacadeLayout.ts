import { ENTRY } from './Layout';

export type SecondaryFacade = 'east' | 'west' | 'rear';
export interface FacadeOpening {
  id: string;
  side: SecondaryFacade;
  use: 'apartment' | 'stair';
  /** X on the rear wall, Z on an end wall. */
  along: number;
  y: number;
  width: number;
  height: number;
  variant: number;
}

/** One room-window stack per gable; the rear shows dwellings plus the stairwell. */
export const SECONDARY_OPENINGS: readonly FacadeOpening[] = Array.from({ length: 4 }, (_, floor) => [
  ...(['east', 'west'] as const).map(side => ({
    id: `${side}/room/${floor}`, side, use: 'apartment' as const, along: -4.6,
    y: floor * 3 + 1.55, width: .85, height: 1.25, variant: floor + (side === 'west' ? 1 : 0),
  })),
  ...[-5.75, -3.76].map((along, bay) => ({
    id: `rear/room/${floor}/${bay}`, side: 'rear' as const, use: 'apartment' as const,
    along, y: floor * 3 + 1.55, width: 1.22, height: 1.45, variant: floor + bay,
  })),
  {
    id: `rear/stair/${floor}`, side: 'rear' as const, use: 'stair' as const,
    along: ENTRY.x, y: [2.6, 5.6, 8.6, 11.1][floor], width: .65, height: 1.05, variant: 2,
  },
]).flat();

export type WindowFinish = 'dark' | 'glass' | 'glassLight' | 'frame' | 'curtain' | 'warm';
export interface WindowPart {
  finish: WindowFinish;
  role: 'reveal' | 'glazing' | 'frame' | 'curtain';
  x: number; y: number; z: number;
  w: number; h: number; d: number;
}

/** Actual render boxes, in world coordinates; tests inspect these same emitted parts. */
export function windowParts(opening: FacadeOpening): WindowPart[] {
  const { width: w, height: h } = opening;
  const parts: WindowPart[] = [];
  const add = (finish: WindowFinish, role: WindowPart['role'], u: number, v: number, depth: number, width: number, height: number, thickness: number) => {
    const rear = opening.side === 'rear';
    const sign = opening.side === 'west' ? -1 : 1;
    parts.push({ finish, role,
      x: rear ? opening.along - u : (sign === 1 ? 1 + depth : -7 - depth),
      y: opening.y + v,
      z: rear ? -7 - depth : opening.along - sign * u,
      w: rear ? width : thickness, h: height, d: rear ? thickness : width,
    });
  };
  add('dark', 'reveal', 0, 0, .1, w + .19, h + .2, .15);
  add(opening.variant % 3 === 0 ? 'glassLight' : 'glass', 'glazing', 0, 0, .195, w, h, .035);
  add('frame', 'frame', -w / 2 - .025, 0, .235, .075, h + .13, .12);
  add('frame', 'frame', w / 2 + .025, 0, .235, .075, h + .13, .12);
  add('frame', 'frame', 0, h / 2 + .025, .235, w + .12, .075, .12);
  add('frame', 'frame', 0, -h / 2 - .04, .28, w + .27, .09, .27);
  add('frame', 'frame', .12, 0, .25, .055, h, .07);
  if (opening.use === 'apartment' && opening.variant % 3 === 0)
    add('curtain', 'curtain', -w * .3, 0, .225, w * .2, h - .1, .025);
  return parts;
}
