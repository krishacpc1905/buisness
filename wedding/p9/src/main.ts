import '@fontsource/jaini/400.css';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import './style.css';
import { Group, Light, LoadingManager, Mesh, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Texture, TextureLoader, Timer, Vector2, Vector3, Vector4, WebGLRenderer, type BufferGeometry, type Object3D } from 'three';
import { chapters, HOURS } from './chapters/index.ts';
import { STEP_OUT } from './chapters/patrika.ts';
import type { Moment, Stage } from './chapters/types.ts';
import { createCameraPath } from './journey/path.ts';
import { createScroll } from './journey/scroll.ts';
import { setFireTime } from './kit/fire.ts';
import { Lamps } from './kit/lamps.ts';
import { clamp, ease, follow, mix, ramp } from './kit/math.ts';
import { setPetalWorld } from './kit/petals.ts';
import { air, createKit } from './kit/stone.ts';
import { loadShared } from './ui/api.ts';
import { contactList } from './ui/contacts.ts';
import { button, el, pointer, show } from './ui/page.ts';
import { Sound } from './ui/sound.ts';
import { longDate, mapLink, names, wedding, weekday } from './wedding.ts';
import { createDay } from './world/day.ts';
import { createFeast } from './world/feast.ts';
import { createFar, createGhat } from './world/ghat.ts';
import { createMandir } from './world/mandir.ts';
import { createSharpness } from './world/sharpness.ts';
import { createWater, NOT_IN_MIRROR } from './world/water.ts';

const root = document.documentElement;
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const journeyElement = document.querySelector<HTMLElement>('#journey')!;

/** A browser without 3D graphics still gets the invitation, in words. */
function plainInvitation() {
  const sheet = el('article', 'plain'), map = el('a', 'chip', 'Open the map');
  map.href = mapLink;
  sheet.append(el('h1', 'title', `The ${wedding.family} family invites you to the wedding of ${names}`), el('p', 'text', `${weekday}, ${longDate}. ${wedding.venue.name}, ${wedding.venue.address}.`));
  for (const event of wedding.celebrations) sheet.append(el('h2', 'title', event.name), el('p', 'text', `${event.time}, ${event.place}`));
  sheet.append(map, contactList(true), el('p', 'text', 'This browser has 3D graphics turned off, so the walk through the mandir is not shown here.'));
  journeyElement.append(sheet);
  root.classList.remove('building');
}
let renderer: WebGLRenderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  plainInvitation();
  throw error;
}

// Every visit starts on the river before dawn.
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
root.classList.add('loading');

const phone = window.matchMedia('(pointer: coarse)').matches;
const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => calmQuery.matches;
const guest = (new URLSearchParams(location.search).get('to') ?? '').trim().slice(0, 40);

// The page: one tall section for each chapter, with a screen pinned inside it.
const pins: HTMLElement[] = [];
const sections = chapters.map((chapter) => {
  const section = el('section', `chapter ${chapter.id}`), pin = el('div', 'pin');
  section.id = chapter.id;
  section.style.setProperty('--screens', String(chapter.screens));
  section.setAttribute('aria-label', chapter.title);
  section.append(pin);
  pins.push(pin);
  journeyElement.append(section);
  return section;
});
const scroll = createScroll(sections);
const place = (id: string) => chapters.findIndex((chapter) => chapter.id === id);

renderer.toneMapping = NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const pause = () => new Promise<void>((done) => setTimeout(done, 0));
// One frame of the quiet page is painted before the heavy work starts.
await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));

const pictures = new LoadingManager();
const loaded = new Promise<void>((done) => { pictures.onLoad = done; });
const loader = new TextureLoader(pictures);
const scene = new Scene();
const camera = new PerspectiveCamera(50, 1, 0.08, 1100);
camera.layers.enable(NOT_IN_MIRROR);
const kit = createKit(loader, renderer);
const lamps = new Lamps(scene);
const day = createDay(renderer, scene, phone ? 1536 : 2560);
const water = createWater(scene, camera, phone ? 640 : 1024);
const tintFar = createFar(scene);
await pause();
const mandir = createMandir(kit);
await pause();
const ghat = createGhat(kit, wedding.celebrations.length);
await pause();
const feast = createFeast(scene, phone, ghat.towers);
scene.add(mandir.outside, mandir.inside, ghat.group);
// Where the lamps burn inside: the first hall, before Ganesha, the great hall, the last hall, and the sanctum.
([[0, 13.4, 23, 1], [-4.4, 12.6, 11.7, 1.2], [0, 14, 9, 1.1], [0, 14, -1, 1.2], [0, 13, -13, 1.6]] as const).forEach((lamp, i) => air.lamps.value[i].set(lamp[0], lamp[1], lamp[2], lamp[3]));

const shift = new Vector3(), turn = new Vector2();
const narrow = () => camera.aspect < 0.8;
let path = createCameraPath(chapters, window.innerWidth / window.innerHeight < 0.8);
const sharpness = createSharpness(renderer, phone);
// The canvas is 100lvh tall, so a phone's address bar sliding away does not resize it.
const resize = () => {
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  const before = narrow();
  sharpness.fit(width, height);
  camera.aspect = width / height;
  camera.fov = camera.aspect < 0.8 ? 58 : camera.aspect < 1.2 ? 52 : 43;
  camera.updateProjectionMatrix();
  if (narrow() !== before) path = createCameraPath(chapters, narrow());
};
new ResizeObserver(resize).observe(canvas);
resize();

// What stays on the screen: the way back, the sound, a lamp for each chapter, and the guide.
const sound = new Sound();
const home = el('a', 'corner home', names);
home.href = '#welcome';
home.setAttribute('aria-label', `${names}: back to the start`);
home.addEventListener('click', (event) => { event.preventDefault(); travel('welcome', 0); });
const soundButton = button('corner sound', '', () => { sound.toggle(); });
const bars = el('span', 'bars'), soundWord = el('span', '', 'Sound off');
bars.append(el('i'), el('i'), el('i'));
soundButton.append(bars, soundWord);
const nav = el('nav', 'lamps');
nav.setAttribute('aria-label', 'Chapters');
const marks = chapters.map((chapter, i) => {
  const mark = el('a'), name = el('span', '', chapter.title);
  mark.href = `#${chapter.id}`;
  mark.append(name);
  mark.addEventListener('click', (event) => { event.preventDefault(); travel(chapter.id, chapter.stops.at(chapter.id === 'patrika' ? 0 : -1)?.at ?? (i ? 0.4 : 0)); });
  nav.append(mark);
  return mark;
});
const veil = el('div', 'veil');
veil.setAttribute('aria-hidden', 'true');
veil.append(el('i'), el('i'));

/** Every place where the walk pauses, in order. */
const stops = chapters.flatMap((chapter, i) => chapter.stops.map((stop) => ({ ...stop, journey: i + stop.at })));
/** With the guide, the walk goes on by itself. Without, each stop waits for the guest. */
let guided = false, waiting = 0;
/** From one card to the next is only a step: the guide's button already names the card after it. */
let brief = false;
const onItsWay = () => (brief ? scroll.goal : undefined) ?? scroll.read();
const nextStop = (from: number) => stops.findIndex((stop) => stop.journey > from + 0.03);
const walkOn = () => {
  const from = onItsWay(), i = nextStop(from);
  if (i < 0) return;
  const stop = stops[i], whole = stop.journey - (stops[i - 1]?.journey ?? 0), seconds = stop.walk < 2 ? stop.walk : Math.max(3, stop.walk * clamp((stop.journey - from) / whole));
  waiting = 0;
  brief = stop.walk < 2;
  if (calm()) { leap(stop.journey); arrive(i); } else scroll.glide(stop.journey, seconds, () => arrive(i));
};
const arrive = (i: number) => {
  waiting = guided ? (stops[i].stay ?? 0) : 0;
  if (!waiting) guided = false;
};
scroll.onTaken(() => { guided = false; waiting = 0; });
// A guest who rings the bell or offers flowers is given time to enjoy it.
window.addEventListener('pointerdown', (event) => { if (waiting && !(event.target instanceof Element && event.target.closest('.guide'))) waiting = Math.max(waiting, 9); });

const guide = button('guide', '', () => {
  if (scroll.walking && !brief) { scroll.stop(); guided = false; return; }
  // Before the Ram Darbar the guide keeps the lead; after it, each stop has something to read.
  guided = journey < place('patrika');
  walkOn();
});
const guideWord = el('span');
guide.append(guideWord);
document.body.append(home, soundButton, nav, guide, veil);

let leaping = 0;
/** Goes straight to a far-off place: a curtain closes, and opens there. */
const leap = (to: number) => {
  scroll.stop();
  guided = false;
  waiting = 0;
  const arriveAt = () => { if (to > 0.5) opening.value = 1; scroll.jump(to); Object.assign(glide, { value: to, speed: 0 }); };
  if (calm()) return arriveAt();
  window.clearTimeout(leaping);
  veil.classList.add('closed');
  leaping = window.setTimeout(() => { arriveAt(); leaping = window.setTimeout(() => veil.classList.remove('closed'), 180); }, 720);
};
function travel(id: string, at: number) {
  const to = place(id) + at, far = Math.abs(to - journey);
  if (root.classList.contains('loading')) return void begin(to);
  if (far > 0.75 || calm()) return leap(to);
  // From card to card.
  brief = far < 0.12;
  scroll.glide(to, brief ? 0.9 : 2 + far * 9);
}

/** Resolves when the murtis, the stone and every chapter are there. */
let doneBuilding: () => void;
const built = new Promise<void>((done) => { doneBuilding = done; });
/** Starts the guided walk, or goes to `to` when the guest skipped it. */
async function begin(to?: number) {
  root.classList.add('waiting');
  await built;
  root.classList.remove('waiting');
  if (to !== undefined) return leap(to);
  guided = true;
  walkOn();
}

const groups = chapters.map((chapter) => { const group = new Group(); group.name = chapter.id; return group; });
const plays: (((moment: Moment) => void) | undefined)[] = [];
const awaited: Promise<unknown>[] = [];
const opening = { value: 0 };
const buildChapter = (index: number) => {
  const stage: Stage = {
    group: groups[index], pin: pins[index], camera, kit, loader, lamps, water, sound, feast, shift, turn, phone, narrow, calm, guest, opening, travel, onward: () => { if (!scroll.walking || brief) walkOn(); },
    begin: () => void begin(), waitFor: (thing) => { awaited.push(thing); },
  };
  plays[index] = chapters[index].build(stage);
  scene.add(groups[index]);
};

const hours = HOURS.map(([id, at, hour]) => [place(id) + at, hour] as const);
const hourAt = (at: number) => {
  const next = hours.findIndex(([when]) => when > at);
  if (next <= 0) return next ? hours.at(-1)![1] : hours[0][1];
  const [a, b] = [hours[next - 1], hours[next]];
  return mix(a[1], b[1], (at - a[0]) / (b[0] - a[0]));
};
const [PORCH, HALL, OUT, RIVER] = [place('mandir') + 0.62, place('mandir') + 0.95, place('patrika') + STEP_OUT[0], place('nimantran')];

const timer = new Timer();
timer.connect(document);
/** Nearer things are drawn first, so that the graphics card can skip what they hide. */
let within: boolean | undefined;
const order = (now: boolean) => {
  if (now === within) return;
  within = now;
  const rank = (group: Object3D, n: number) => group.traverse((part) => { if (part instanceof Group) part.renderOrder = n; });
  groups.forEach((group) => rank(group, now ? -4 : -2));
  rank(mandir.inside, now ? -3 : 0);
  rank(mandir.outside, now ? -2 : -1);
  rank(ghat.group, now ? -1 : -1);
};
const canvasSize = new Vector2();
scene.traverse((part) => { if (part instanceof Light) part.layers.enable(31); });
let journey = scroll.read();
const glide = { value: journey, speed: 0 };
let seconds = 0, here = -1, told = '';
const look = { x: 0, y: 0 };

/** Shapes that the graphics card has not seen yet. Each batch is drawn once, two pixels wide, under the real picture. */
const cold: Object3D[][] = [], WARM = 31, whole = new Vector4();
const warm = (parts: Object3D[]) => {
  const undo: (() => void)[] = [], mask = camera.layers.mask;
  for (const part of parts) {
    const { frustumCulled } = part;
    part.frustumCulled = false;
    part.layers.enable(WARM);
    undo.push(() => { part.frustumCulled = frustumCulled; part.layers.disable(WARM); });
    for (let up: Object3D | null = part; up; up = up.parent) if (!up.visible) { const hidden = up; hidden.visible = true; undo.push(() => { hidden.visible = false; }); }
  }
  camera.layers.set(WARM);
  renderer.getViewport(whole);
  renderer.setViewport(0, 0, 2, 2);
  renderer.render(scene, camera);
  renderer.setViewport(whole);
  camera.layers.mask = mask;
  undo.reverse().forEach((put) => put());
};

const frame = (now: number) => {
  timer.update(now);
  const dt = clamp(timer.getDelta(), 0, 0.1);
  seconds += dt;
  const batch = cold.shift();
  if (batch) warm(batch);
  const target = scroll.read();
  // A spring turns the steps of a mouse wheel into one motion.
  if (calm()) Object.assign(glide, { value: target, speed: 0 });
  else follow(glide, target, 9, dt);
  journey = glide.value;
  if (waiting > 0 && !document.hidden) { waiting -= dt; if (waiting <= 0) walkOn(); }

  // The opening starts in the last hour of the night. A guest who walks on early takes the morning along.
  if (journey > 0.5) opening.value = Math.min(1, opening.value + dt / 2.5);
  const hour = hourAt(journey) - (1 - opening.value) * 1.75, inside = ramp(PORCH, HALL, journey) * (1 - ramp(OUT, place('patrika') + STEP_OUT[1], journey));
  setFireTime(seconds);
  air.time.value = seconds;
  air.wind.value = calm() ? 0.25 : 0.7;

  path.move(journey, camera);
  shift.set(0, 0, 0);
  turn.set(0, 0);
  chapters.forEach((chapter, i) => {
    const [before, after] = chapter.reach ?? [1, 1];
    groups[i].visible = journey > i - before && journey < i + 1 + after;
    if (groups[i].visible) plays[i]?.({ p: journey - i, goal: scroll.goal === undefined ? undefined : scroll.goal - i, dt, time: seconds, hour });
  });
  camera.position.add(shift);
  camera.rotation.y += turn.x;
  camera.rotation.x += turn.y;
  if (!calm()) {
    look.x = ease(look.x, pointer.x, 3, dt);
    look.y = ease(look.y, pointer.y, 3, dt);
    camera.rotation.y -= look.x * 0.035;
    camera.rotation.x -= look.y * 0.022;
  }
  camera.updateMatrixWorld();

  day.update(hour, camera.position, seconds, journey > HALL && journey < OUT);
  renderer.toneMappingExposure = mix(1.2, 1.28, day.now.night);
  setPetalWorld(seconds, day.now.tint);
  tintFar(day.now);
  ghat.flags.setLight(day.now.tint);
  mandir.pennant.setLight(day.now.tint);
  renderer.getDrawingBufferSize(canvasSize);
  feast.update(hour, dt, canvasSize.y / (2 * Math.tan((camera.fov * Math.PI) / 360)));
  // Only out on the river, at the end, does the guest see the mandir in the water. Before that the sky is all it mirrors.
  water.setPlain(1 - ramp(RIVER - 0.12, RIVER + 0.16, journey));
  water.update(day.now);
  lamps.update(camera.position);
  sound.place(1 - inside * 0.8, day.now.night * (1 - inside), inside, (1 - day.now.night) * (1 - inside * 0.7));

  const index = clamp(Math.floor(journey), 0, chapters.length - 1);
  if (index !== here) {
    here = index;
    marks.forEach((mark, i) => {
      mark.classList.toggle('past', i < index);
      mark.classList.toggle('here', i === index);
      if (i === index) mark.setAttribute('aria-current', 'true'); else mark.removeAttribute('aria-current');
    });
  }
  const far = scroll.walking && !brief, next = nextStop(onItsWay()), label = far ? 'Pause the walk' : (stops[next]?.label ?? '');
  if (label !== told) guideWord.textContent = told = label;
  guide.classList.toggle('walking', far);
  guide.style.setProperty('--wait', waiting > 0 ? String(clamp(1 - waiting / 11)) : '0');
  show(guide, !!label && !root.classList.contains('loading') && (journey > 0.12 || scroll.walking));
  root.classList.toggle('started', journey > 0.12);
  if (soundButton.classList.contains('playing') !== sound.on) { soundButton.classList.toggle('playing', sound.on); soundWord.textContent = sound.on ? 'Sound on' : 'Sound off'; }

  order(inside > 0.5);
  // Before the picture is drawn: a change of resolution empties the canvas.
  sharpness.watch(now, (size) => water.setMirror(size));
  renderer.render(scene, camera);
};

buildChapter(0);
// The sky first: every material mirrors it, and is prepared for that. Then all of them at once, beside the page and not in its way.
path.move(0, camera);
day.update(hourAt(0) - 1.75, camera.position, 0);
await renderer.compileAsync(scene, camera);
renderer.setAnimationLoop(frame);
root.classList.remove('building');
void loadShared();
// The other chapters are built one at a time while the welcome is written.
for (let i = 1; i < chapters.length; i++) {
  await pause();
  buildChapter(i);
  await renderer.compileAsync(groups[i], camera, scene);
}
await Promise.allSettled([loaded, ...awaited]);
// Everything is sent to the graphics card now, a little in each frame, so that no first sight of it stutters.
// What lies inside, and small bright things, are left out of the river's mirror.
for (const part of [mandir.inside, ...groups.slice(0, -1)]) part.traverse((piece) => { piece.layers.set(NOT_IN_MIRROR); });
const nextFrame = () => new Promise((done) => (document.hidden ? setTimeout(done, 0) : requestAnimationFrame(done)));
const textures = new Set<Texture>();
scene.traverse((part) => {
  if (part instanceof Mesh) for (const material of [part.material].flat()) for (const value of Object.values(material)) if (value instanceof Texture && value.image && !value.isRenderTargetTexture) textures.add(value);
});
for (const texture of textures) { renderer.initTexture(texture); await nextFrame(); }
for (const group of groups) await renderer.compileAsync(group, camera, scene);
let batch: Object3D[] = [], bytes = 0;
scene.traverse((part) => {
  if (!(part instanceof Mesh)) return;
  batch.push(part);
  for (const attribute of Object.values((part.geometry as BufferGeometry).attributes)) bytes += attribute.array.byteLength;
  if (bytes > 3e6) { cold.push(batch); batch = []; bytes = 0; }
});
cold.push(batch);
while (cold.length) await nextFrame();
root.classList.remove('loading');
root.classList.add('ready');
doneBuilding!();

if (import.meta.env.DEV) {
  // For testing: goes to a point of the journey and plays some seconds there, even in a hidden tab.
  const go = (at: number, play = 2, dawn = true) => {
    renderer.setAnimationLoop(null);
    if (dawn) opening.value = 1;
    scroll.jump(at);
    Object.assign(glide, { value: at, speed: 0 });
    let now = performance.now();
    for (let i = 0; i < play * 20; i++) frame((now += 50));
    renderer.setAnimationLoop(frame);
  };
  Object.assign(window, { p9: { scene, camera, renderer, chapters, mandir, ghat, water, day, feast, go, at: () => journey, path: () => path, walking: () => scroll.walking, waiting: () => waiting } });
}
