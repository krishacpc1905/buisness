// Prepares the couple's photos: node tools/photos.mjs <folder with the originals>
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const source = process.argv[2] ?? '../photos';
const files = readdirSync(source).filter((file) => /\.(png|jpe?g|webp)$/i.test(file)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
await Promise.all(files.map((file, i) => sharp(join(source, file)).rotate().resize(900, 1200, { fit: 'cover' }).webp({ quality: 78 }).toFile(`public/photos/${i + 1}.webp`)));
console.log(`${files.length} photos: ${files.join(', ')}`);
