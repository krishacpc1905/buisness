import { CanvasTexture, Color, MeshStandardMaterial, SRGBColorSpace, type Texture } from 'three';
import { createSurface } from '../engine/surface.ts';
import type { Pack } from './pack.ts';
import type { Rig } from './rig.ts';

/** The unit number on the shoulder, painted through a stencil. */
function stencil(text: string) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), pen = canvas.getContext('2d')!;
  pen.fillStyle = '#efe9da'; pen.font = '700 190px "Instrument Sans Variable", sans-serif'; pen.textAlign = 'center'; pen.textBaseline = 'middle';
  pen.fillText(text, 128, 138);
  pen.clearRect(0, 126, 256, 9);
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

/** Gives the character its materials. Returns a way to set how brightly its lamps glow. */
export function dressRig(rig: Rig, pack: Pack, hall: Texture) {
  const lamps: { value: number }[] = [], { wear, patina } = pack;
  const looks: Record<string, () => MeshStandardMaterial> = {
    suit: () => createSurface({ worn: true, roughness: 0.86, metalness: 0, scale: 2.6, dirt: 0.55, bump: 0.5 }),
    ceramic: () => createSurface({ worn: true, roughness: 0.38, metalness: 0, scale: 1.1, dirt: 0.7, bump: 0.09, wear }),
    metal: () => createSurface({ worn: true, roughness: patina ? 0.34 : 0.4, metalness: 0.85, scale: 1.5, dirt: 0.7, bump: 0.16, wear, patina }),
    glow: () => createSurface({ worn: true, roughness: 0.5, metalness: 0, dirt: 0 }),
    visor: () => new MeshStandardMaterial({ color: pack.visor ?? '#6e4416', metalness: 1, roughness: 0.07 }),
    decal: () => new MeshStandardMaterial({ map: stencil(pack.name.replace(/\D/g, '') || '00'), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }),
  };
  for (const mesh of rig.meshes) {
    mesh.frustumCulled = false;
    const own = mesh.material as MeshStandardMaterial;
    if (pack.finish === 'suit' && looks[own.name]) {
      const material = looks[own.name](); material.name = own.name; mesh.material = material;
      const uniforms = material.userData.uniforms;
      if (uniforms) { uniforms.uGlowColor.value = new Color(pack.glow); if (own.name === 'glow') lamps.push(uniforms.uGlow); }
    }
    // The character takes more of the hall's reflected light than the walls do.
    Object.assign(mesh.material, { envMap: hall, envMapIntensity: (mesh.material as MeshStandardMaterial).name === 'visor' ? 1.8 : 1.2 });
    const name = (mesh.material as MeshStandardMaterial).name;
    mesh.castShadow = name !== 'glow' && name !== 'decal'; mesh.receiveShadow = true;
  }
  return (level: number) => { for (const lamp of lamps) lamp.value = level * 2.4; };
}
