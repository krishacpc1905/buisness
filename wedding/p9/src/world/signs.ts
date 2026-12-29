import { CanvasTexture, SRGBColorSpace } from 'three';

/** Letters painted on a board, once their typeface has arrived. */
export function lettering(text: string, wide: number, tall: number, paint: string, ground: string) {
  const canvas = document.createElement('canvas'), k = 256;
  canvas.width = wide * k;
  canvas.height = tall * k;
  const g = canvas.getContext('2d')!, texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = () => {
    g.fillStyle = ground;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = paint;
    g.lineWidth = k * 0.03;
    g.strokeRect(k * 0.06, k * 0.06, canvas.width - k * 0.12, canvas.height - k * 0.12);
    g.fillStyle = paint;
    g.font = `400 ${canvas.height * 0.72}px Jaini`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, canvas.width / 2, canvas.height * 0.54);
    texture.needsUpdate = true;
  };
  draw();
  void document.fonts.load('400 80px Jaini', text).then(draw);
  return texture;
}
