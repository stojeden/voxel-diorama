import { MeshStandardMaterial } from 'three';

const finishes = {
  cream:{color:0xe8dbad,roughness:.91},pale:{color:0xf4e8c6,roughness:.86},
  ochre:{color:0xc6a45e,roughness:.88},olive:{color:0x76785b,roughness:.8},
  roof:{color:0xd8b95f,roughness:.92},concrete:{color:0xb2ac99,roughness:.95},
  dark:{color:0x293d40,roughness:.59},glass:{color:0x527a7d,roughness:.22,metalness:.24},
  glassLight:{color:0x91b3ad,roughness:.27,metalness:.12},frame:{color:0xe9e4cc,roughness:.66},
  curtain:{color:0xb2b798,roughness:.95},warm:{color:0xcba76d,roughness:.93},
  green:{color:0x386958,roughness:.84},awning:{color:0x527d54,roughness:.96},
  wood:{color:0x886440,roughness:.93},steel:{color:0x4b5650,roughness:.7},
} as const;
export type ArtFinish = keyof typeof finishes;
let materials:Record<ArtFinish,MeshStandardMaterial>|undefined;

/** One approved palette for the reference tile and every member of the block family. */
export function getArtMaterials():Record<ArtFinish,MeshStandardMaterial> {
  return materials??=Object.fromEntries(Object.entries(finishes).map(([id,params])=>[id,new MeshStandardMaterial(params)])) as Record<ArtFinish,MeshStandardMaterial>;
}
