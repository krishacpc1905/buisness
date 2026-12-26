// Prepares the couple's photos and the Canva card's drawing: node tools/photos.mjs <folder with the originals>
import { join } from 'node:path';
import sharp from 'sharp';

const source = process.argv[2] ?? '../photos';
const photos = { beach: 'i1.png', forest: 'i2.png', hills: 'i3.png', jetty: 'i6.png', meadow: 'i7.png' };
await Promise.all([
  ...Object.entries(photos).map(([name, file]) =>
    sharp(join(source, file)).resize(900, 1200, { fit: 'cover' }).webp({ quality: 78 }).toFile(`public/photos/${name}.webp`)),
  // The drawing at the top of the card designed in Canva, without its lettering.
  sharp('design/card.png').extract({ left: 0, top: 0, width: 1240, height: 1080 }).resize(1000).webp({ quality: 84 }).toFile('public/card.webp'),
  // The whole card, for the preview that chat apps show with the link.
  sharp('design/card.png').resize(860).jpeg({ quality: 84 }).toFile('public/share.jpg'),
]);
