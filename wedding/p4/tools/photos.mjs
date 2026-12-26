// Prepares the couple's photos for the mirrors: node tools/photos.mjs <folder with the originals>
import { join } from 'node:path';
import sharp from 'sharp';

const source = process.argv[2] ?? '../photos';
const photos = { beach: 'i1.png', forest: 'i2.png', hills: 'i3.png', palace: 'i4.png', road: 'i5.png' };
await Promise.all(Object.entries(photos).map(([name, file]) =>
  sharp(join(source, file)).resize(900, 1200, { fit: 'cover' }).webp({ quality: 78 }).toFile(`public/photos/${name}.webp`)));
