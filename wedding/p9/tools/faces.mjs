// Paints the faces of the murtis, as the painters of Jaipur do once the marble is polished: node tools/faces.mjs
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const SIZE = 1024;
/** Both sides of the face from one drawing of the viewer's right half. */
const twice = (svg) => `${svg}<g transform="translate(${SIZE} 0) scale(-1 1)">${svg}</g>`;

/** Metres on the face to pixels of the picture. */
const human = ({ skin, blush, lip, iris = '#3a1d0e', tilak, eye = 1, lash = 1, extra = '' }) => {
  const S = SIZE / 0.3, X = (x) => 512 + x * S, Y = (y) => 512 - y * S;
  const ex = X(0.0335), ey = Y(0.0032), w = 74 * eye, h = 31 * eye;
  // A lotus-petal eye: nearly level below, arched above, drawn out at the outer corner.
  const shape = `M ${ex - w} ${ey + 9} C ${ex - w * 0.62} ${ey - h * 0.72} ${ex - w * 0.1} ${ey - h * 1.12} ${ex + w * 0.3} ${ey - h * 0.92} C ${ex + w * 0.66} ${ey - h * 0.7} ${ex + w * 0.9} ${ey - h * 0.22} ${ex + w * 1.12} ${ey - 3} C ${ex + w * 0.7} ${ey + h * 0.52} ${ex + w * 0.2} ${ey + h * 0.86} ${ex - w * 0.2} ${ey + h * 0.74} C ${ex - w * 0.55} ${ey + h * 0.64} ${ex - w * 0.85} ${ey + h * 0.42} ${ex - w} ${ey + 9} Z`;
  const half = `
    <ellipse cx="${X(0.043)}" cy="${Y(-0.03)}" rx="86" ry="72" fill="url(#blush)"/>
    <path d="M ${ex - w * 0.92} ${ey - 6} C ${ex - w * 0.4} ${ey - h * 1.75} ${ex + w * 0.5} ${ey - h * 1.8} ${ex + w * 1.1} ${ey - 16}" fill="none" stroke="#7a4632" stroke-width="5" opacity="0.5" filter="url(#soft)"/>
    <clipPath id="eye"><path d="${shape}"/></clipPath>
    <path d="${shape}" fill="#fffdf6"/>
    <g clip-path="url(#eye)">
      <circle cx="${ex + 2}" cy="${ey - 2}" r="${28 * eye}" fill="${iris}"/><circle cx="${ex + 2}" cy="${ey - 2}" r="${28 * eye}" fill="none" stroke="#140806" stroke-width="5"/>
      <circle cx="${ex + 2}" cy="${ey - 2}" r="${13 * eye}" fill="#080302"/><circle cx="${ex + 11}" cy="${ey - 12}" r="${6.4 * eye}" fill="#fff"/>
      <path d="${shape}" fill="none" stroke="#5a2f22" stroke-width="16" opacity="0.28" transform="translate(0 5)"/>
    </g>
    <path d="M ${ex - w - 7} ${ey + 12} C ${ex - w * 0.62} ${ey - h * 0.74} ${ex - w * 0.1} ${ey - h * 1.16} ${ex + w * 0.3} ${ey - h * 0.96} C ${ex + w * 0.66} ${ey - h * 0.74} ${ex + w * 0.92} ${ey - h * 0.26} ${ex + w * 1.36} ${ey - 13}" fill="none" stroke="#160a07" stroke-width="${10.5 * lash}" stroke-linecap="round"/>
    <path d="M ${ex + w * 1.14} ${ey - 3} C ${ex + w * 0.7} ${ey + h * 0.54} ${ex + w * 0.2} ${ey + h * 0.9} ${ex - w * 0.2} ${ey + h * 0.78} C ${ex - w * 0.55} ${ey + h * 0.68} ${ex - w * 0.85} ${ey + h * 0.44} ${ex - w - 4} ${ey + 11}" fill="none" stroke="#26120c" stroke-width="${5 * lash}" stroke-linecap="round"/>
    <path d="M ${X(0.0135)} ${Y(0.0245)} C ${X(0.026)} ${Y(0.0345)} ${X(0.042)} ${Y(0.0365)} ${X(0.0625)} ${Y(0.0215)} C ${X(0.044)} ${Y(0.0315)} ${X(0.028)} ${Y(0.0295)} ${X(0.0135)} ${Y(0.0205)} Z" fill="#1d0e09"/>
    <ellipse cx="${X(0.0085)}" cy="${Y(-0.0345)}" rx="11" ry="4.4" fill="#6b3022" opacity="0.6" filter="url(#soft)"/>`;
  const mouth = `
    <path d="M ${X(-0.0235)} ${Y(-0.0562)} C ${X(-0.0145)} ${Y(-0.0548)} ${X(-0.007)} ${Y(-0.0512)} ${X(-0.0035)} ${Y(-0.0512)} C ${X(-0.0015)} ${Y(-0.0514)} ${X(-0.001)} ${Y(-0.0526)} ${X(0)} ${Y(-0.0528)} C ${X(0.001)} ${Y(-0.0526)} ${X(0.0015)} ${Y(-0.0514)} ${X(0.0035)} ${Y(-0.0512)} C ${X(0.007)} ${Y(-0.0512)} ${X(0.0145)} ${Y(-0.0548)} ${X(0.0235)} ${Y(-0.0562)} C ${X(0.0145)} ${Y(-0.0672)} ${X(0.006)} ${Y(-0.0692)} ${X(0)} ${Y(-0.0692)} C ${X(-0.006)} ${Y(-0.0692)} ${X(-0.0145)} ${Y(-0.0672)} ${X(-0.0235)} ${Y(-0.0562)} Z" fill="${lip}"/>
    <path d="M ${X(-0.0262)} ${Y(-0.0545)} C ${X(-0.0165)} ${Y(-0.0622)} ${X(-0.006)} ${Y(-0.0606)} ${X(0)} ${Y(-0.0612)} C ${X(0.006)} ${Y(-0.0606)} ${X(0.0165)} ${Y(-0.0622)} ${X(0.0262)} ${Y(-0.0545)}" fill="none" stroke="#5e130f" stroke-width="4.6" stroke-linecap="round"/>
    <ellipse cx="512" cy="${Y(-0.065)}" rx="22" ry="4.5" fill="#fff" opacity="0.26" filter="url(#soft)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
    <defs><radialGradient id="blush"><stop offset="0" stop-color="${blush}" stop-opacity="0.5"/><stop offset="1" stop-color="${blush}" stop-opacity="0"/></radialGradient><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter></defs>
    <rect width="100%" height="100%" fill="${skin}"/>${extra}${twice(half)}${mouth}${tilak(X, Y)}</svg>`;
};
/** The mark of Vishnu: two white lines that meet between the brows, and a red one inside. */
const urdhva = (X, Y) => `<path d="M ${X(-0.0085)} ${Y(0.06)} L ${X(-0.0068)} ${Y(0.022)} C ${X(-0.005)} ${Y(0.0135)} ${X(0.005)} ${Y(0.0135)} ${X(0.0068)} ${Y(0.022)} L ${X(0.0085)} ${Y(0.06)}" fill="none" stroke="#f0b93a" stroke-width="10" stroke-linecap="round"/><path d="M 512 ${Y(0.06)} L 512 ${Y(0.0225)}" stroke="#c21a14" stroke-width="11" stroke-linecap="round"/>`;
const bindi = (X, Y) => `<circle cx="512" cy="${Y(0.0268)}" r="15.5" fill="#c4161c"/><circle cx="512" cy="${Y(0.0268)}" r="20.5" fill="none" stroke="#e8a92e" stroke-width="3.4"/><circle cx="512" cy="${Y(0.0195)}" r="4.4" fill="#e8a92e"/>`;

const ganesh = () => {
  const S = SIZE / 0.6, X = (x) => 512 + x * S, Y = (y) => 512 - y * S, ex = X(0.114), ey = Y(0.0), w = 55, h = 28;
  const shape = `M ${ex - w} ${ey + 7} C ${ex - w * 0.5} ${ey - h} ${ex + w * 0.3} ${ey - h * 1.15} ${ex + w * 1.12} ${ey + 5} C ${ex + w * 0.4} ${ey + h * 0.95} ${ex - w * 0.45} ${ey + h * 0.95} ${ex - w} ${ey + 7} Z`;
  const half = `
    <ellipse cx="${X(0.12)}" cy="${Y(-0.075)}" rx="105" ry="80" fill="url(#blush)"/>
    <path d="M ${ex - w} ${ey - 11} C ${ex - w * 0.4} ${ey - h * 1.85} ${ex + w * 0.5} ${ey - h * 1.75} ${ex + w * 1.25} ${ey - 5}" fill="none" stroke="#8a5442" stroke-width="4.5" opacity="0.6" filter="url(#soft)"/>
    <path d="M ${ex - w * 0.8} ${ey + h * 1.25} C ${ex} ${ey + h * 1.75} ${ex + w * 0.7} ${ey + h * 1.3} ${ex + w * 1.1} ${ey + h * 0.9}" fill="none" stroke="#8a5442" stroke-width="3.5" opacity="0.45" filter="url(#soft)"/>
    <clipPath id="eye"><path d="${shape}"/></clipPath><path d="${shape}" fill="#fffdf6"/>
    <g clip-path="url(#eye)"><circle cx="${ex + 1}" cy="${ey + 1}" r="19.5" fill="#43220f"/><circle cx="${ex + 1}" cy="${ey + 1}" r="19.5" fill="none" stroke="#140806" stroke-width="4"/><circle cx="${ex + 1}" cy="${ey + 1}" r="9" fill="#080302"/><circle cx="${ex + 7}" cy="${ey - 6}" r="4.6" fill="#fff"/></g>
    <path d="M ${ex - w - 7} ${ey + 11} C ${ex - w * 0.5} ${ey - h * 1.02} ${ex + w * 0.3} ${ey - h * 1.2} ${ex + w * 1.36} ${ey + 4}" fill="none" stroke="#160a07" stroke-width="8" stroke-linecap="round"/>
    <path d="M ${ex + w * 1.14} ${ey + 5} C ${ex + w * 0.4} ${ey + h} ${ex - w * 0.45} ${ey + h} ${ex - w - 3} ${ey + 9}" fill="none" stroke="#26120c" stroke-width="4" stroke-linecap="round"/>
    <path d="M ${ex - w * 0.95} ${ey - 45} C ${ex - w * 0.2} ${ey - 70} ${ex + w * 0.7} ${ey - 66} ${ex + w * 1.4} ${ey - 33} C ${ex + w * 0.7} ${ey - 55} ${ex - w * 0.2} ${ey - 59} ${ex - w * 0.95} ${ey - 37} Z" fill="#22110b"/>`;
  // Three lines of sandal paste across the brow.
  const lines = [0.082, 0.1, 0.118].map((y, i) => `<path d="M ${X(-0.083 + i * 0.004)} ${Y(y - 0.006)} Q 512 ${Y(y + 0.009)} ${X(0.083 - i * 0.004)} ${Y(y - 0.006)}" fill="none" stroke="#f0b93a" stroke-width="11" stroke-linecap="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
    <defs><radialGradient id="blush"><stop offset="0" stop-color="#e58c78" stop-opacity="0.5"/><stop offset="1" stop-color="#e58c78" stop-opacity="0"/></radialGradient><filter id="soft"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
    <rect width="100%" height="100%" fill="#f4e6da"/>${twice(half)}${lines}</svg>`;
};

const FACES = {
  ram: human({ skin: '#f3e3d6', blush: '#e08a74', lip: '#c4453a', tilak: urdhva }),
  laxman: human({ skin: '#f4e6da', blush: '#e39079', lip: '#c4453a', tilak: urdhva }),
  sita: human({ skin: '#f6e8dd', blush: '#ec8f80', lip: '#c62a31', tilak: bindi, eye: 1.04, lash: 1.15 }),
  hanuman: human({
    skin: '#ee7a3c', blush: '#d8402a', lip: '#c8372a', tilak: urdhva, eye: 0.96,
    extra: `<ellipse cx="512" cy="686" rx="196" ry="128" fill="#f7a98a" opacity="0.92"/><ellipse cx="512" cy="600" rx="78" ry="60" fill="#f4956f" opacity="0.8"/>`,
  }).replace(/<path d="M [^"]*" fill="#c8372a"\/>/, '').replace(/(stroke="#5e130f" stroke-width=")4\.6/, '$17'),
  ganesh: ganesh(),
};
mkdirSync('public/textures', { recursive: true });
await Promise.all(Object.entries(FACES).map(([name, svg]) => sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(`public/textures/face-${name}.webp`)));
console.log('Painted', Object.keys(FACES).join(', '));
