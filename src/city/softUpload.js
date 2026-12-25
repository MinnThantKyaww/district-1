// Hands a big picture to the graphics card in eight strips, four a frame. In one piece a 2048 px picture froze the game for 0.1 to 0.3 s, and the people
// models bring about forty of them in the first half minute. Same size and sharpness.
import * as THREE from 'three';

let renderer = null;
export const uploadWith = (r) => { renderer = r; };
const frame = () => new Promise((done) => { let once = () => { once = () => {}; done(); }; requestAnimationFrame(() => once()); setTimeout(() => once(), 120); });   // a hidden tab draws no frames: go on anyway

export async function softUpload(texture, strips = 8) {
  const image = texture?.image;
  if (!renderer || !(image instanceof ImageBitmap) || image.height < 1024) return;
  const { width, height } = image, mips = texture.generateMipmaps, tall = Math.ceil(height / strips), at = new THREE.Vector2();
  texture.source.dataReady = false;            // make room on the card, but send nothing yet
  renderer.initTexture(texture);
  for (let y = 0; y < height; y += tall) {
    const part = new THREE.Texture(await createImageBitmap(image, 0, y, width, Math.min(tall, height - y), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    if ((y / tall) % 4 === 0) await frame();   // four strips a frame: about 4 ms
    texture.generateMipmaps = mips && y + tall >= height;   // the smaller copies are made once, after the last strip
    renderer.copyTextureToTexture(part, texture, null, at.set(0, y));
    part.image.close(); part.dispose();
  }
  texture.generateMipmaps = mips;
  texture.source.dataReady = true;
}
