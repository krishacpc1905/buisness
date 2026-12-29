// The fan of glass cards on the first screen. This is the source: `node tools/build-fan.mjs` turns it into fan.js.
// script.js runs fan.js in a worker, away from the page, so the words and the scrolling never wait for it. Where a browser
// cannot do that, script.js imports it instead. Either way they talk in small messages: see `receive` at the end.
import { BackSide, BoxGeometry, Color, ExtrudeGeometry, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, NoToneMapping, PMREMGenerator, PerspectiveCamera, SRGBColorSpace, Scene, Shape, ShapeGeometry, Texture, WebGLRenderer } from 'three';

const WIDE = 540 / 944, RIM = .034, THICK = .04, BEVEL = .009;
const REACH = 1.75; // How far below the cards their pivot sits.

const rounded = (w, h, r) => {
  const s = new Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};

// What the glass reflects: a pale room, two tall white lights and a dark side, so that edges show on a light page.
const room = (renderer) => {
  const scene = new Scene(), panel = (color, power, [w, h, d], [x, y, z], turn = 0) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateZ(turn); scene.add(m); };
  scene.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: '#5f6b8a', side: BackSide })));
  panel('#ffffff', 12, [1.2, 9, .1], [-6, 2, 5]); panel('#ffffff', 5.5, [.34, 12, .1], [-3.7, 1.2, 7], .42); panel('#ffffff', 4.5, [.09, 12, .1], [-3.25, 1.2, 7.2], .42); panel('#ffffff', 10, [8, 1.4, .1], [1, 8, 3]); panel('#ffffff', 9, [.8, 9, .1], [8, 2, 2]);
  panel('#16317f', .7, [5, 12, .1], [7, -2, -2]); panel('#16317f', .7, [5, 12, .1], [-7, -2, -2]); panel('#0d1a45', .5, [14, 5, .1], [0, -8, 1]);
  const maker = new PMREMGenerator(renderer), { texture } = maker.fromScene(scene, .012); maker.dispose();
  return texture;
};

const texture = (bitmap) => {
  const t = new Texture(bitmap);
  t.flipY = false; t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
};
const next = globalThis.requestAnimationFrame ? (f) => requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16), cancel = globalThis.cancelAnimationFrame ? (id) => cancelAnimationFrame(id) : clearTimeout;

const make = async ({ canvas, bitmaps, size }) => {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, failIfMajorPerformanceCaveat: true });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, antialias: true }), scene = new Scene(), camera = new PerspectiveCamera(26, 1, 1, 30), fan = new Group();
  renderer.toneMapping = NoToneMapping;
  renderer.debug.checkShaderErrors = false;
  renderer.setClearColor(0, 0); // See-through: the page's own background shows behind the glass.
  scene.environment = room(renderer);
  scene.add(fan);

  const textures = bitmaps.map(texture);
  const slab = new ExtrudeGeometry(rounded(WIDE + RIM * 2, 1 + RIM * 2, .085), { depth: THICK - BEVEL * 2, bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -THICK / 2 + BEVEL);
  const face = new ShapeGeometry(rounded(WIDE, 1, .055), 14), at = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / WIDE + .5, at.getY(i) + .5);
  const glass = new MeshPhysicalMaterial({ color: '#ffffff', roughness: .02, transmission: 1, thickness: .07, ior: 1.52, attenuationColor: '#8fa6dc', attenuationDistance: .36, envMapIntensity: 1.15 });
  const cards = textures.map((emissiveMap, i) => {
    const card = new Group(), picture = new Mesh(face, new MeshPhysicalMaterial({ color: 0, emissive: '#ffffff', emissiveMap, roughness: .07, specularIntensity: .8, envMapIntensity: .8 }));
    picture.position.z = THICK / 2 + .0006;
    card.add(new Mesh(slab, glass), picture); fan.add(card);
    return card;
  });
  // One picture a frame goes to the graphics card, and the shaders are made ready, before anything is shown.
  for (const t of textures) { renderer.initTexture(t); await new Promise(next); }

  const last = cards.length - 1, ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4;
  let spread = .78 / last; // The angle between two cards. However many there are, the fan stays as wide.
  const pose = (open) => cards.forEach((card, i) => {
    const angle = (i - last / 2) * spread * ease(open * 1.35 - i * .05);
    card.position.set(Math.sin(angle) * REACH, Math.cos(angle) * REACH - REACH, -i * (THICK + .022));
    card.rotation.z = -angle;
  });
  const fit = ([w, h, ratio]) => {
    const half = Math.tan(camera.fov * Math.PI / 360), small = w < 600; if (!w || !h) return;
    spread = (small ? .708 : .78) / last;
    renderer.setPixelRatio(Math.min(Math.max(ratio, 1.5), 2)); // Never above 2, and a little above 1 so thin edges stay smooth.
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.set(.03, -.13, .46 + Math.max(1.5 / 2 / half, (small ? 2.02 : 2.12) / 2 / half / camera.aspect)); camera.updateProjectionMatrix();
  };
  let lean = 0, tip = 0, toLean = 0, toTip = 0, open = 0, time = 0, before = 0, frame = 0;
  const draw = () => { fan.rotation.set(-.1 + tip + Math.sin(time * .43) * .02, -.3 + lean + Math.sin(time * .55) * .07, 0); pose(open); renderer.render(scene, camera); };
  const step = (now) => {
    frame = next(step);
    const d = Math.min(.05, (now - before) / 1000); before = now; time += d; open = Math.min(1.4, open + d / 1.5);
    const k = 1 - Math.exp(-d * 4); lean += (toLean - lean) * k; tip += (toTip - tip) * k;
    draw();
  };
  fit(size); pose(1.4); await renderer.compileAsync(scene, camera); draw();
  // `go` is true only while the fan can be seen. `stopped` means the visitor stopped the clips: it stands open and still.
  return ({ size, look, go, stopped }) => {
    if (size) fit(size);
    if (look) [toLean, toTip] = [look[0] * .28, look[1] * .14];
    if (stopped) open = 1.4;
    if (go === true && !frame) { before = performance.now(); frame = next(step); } else if (go === false && frame) { cancel(frame); frame = 0; }
    if (!frame && (size || stopped)) draw();
  };
};

// The first message brings the canvas and the pictures. The answer is 'ready', or 'none' without WebGL.
export const start = (answer) => {
  let fan; const early = [];
  return async (message) => {
    if (!message.canvas) return fan ? fan(message) : early.push(message);
    fan = await make(message).catch(() => undefined);
    message.canvas.addEventListener('webglcontextlost', () => answer('none'));
    if (fan) early.forEach(fan);
    answer(fan ? 'ready' : 'none');
  };
};
if (typeof document === 'undefined') { const receive = start((word) => postMessage(word)); addEventListener('message', ({ data }) => receive(data)); }
