import '@fontsource/young-serif/latin-400.css';
import '@fontsource/manjari/latin-400.css';
import '@fontsource/manjari/latin-700.css';
import './style.css';
import { Group, LoadingManager, Mesh, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Texture, TextureLoader, Timer, Vector2, Vector3, WebGLRenderer } from 'three';
import { chapters, END_HOUR, WEATHER } from './chapters/index.ts';
import type { Moment, Stage } from './chapters/types.ts';
import { createCameraPath } from './journey/path.ts';
import { createScroll } from './journey/scroll.ts';
import { setFireTime } from './kit/fire.ts';
import { Lamps } from './kit/lamps.ts';
import { createKit } from './kit/materials.ts';
import { clamp, ease, follow, mix, ramp } from './kit/math.ts';
import { setPetalWorld } from './kit/petals.ts';
import { air } from './kit/surface.ts';
import { loadShared } from './ui/api.ts';
import { invitationCard } from './ui/invitation.ts';
import { button, el, pointer } from './ui/page.ts';
import { Sound } from './ui/sound.ts';
import { initials, names } from './wedding.ts';
import { createDay } from './world/day.ts';
import { createHouse } from './world/house.ts';
import { createFar, createLand } from './world/land.ts';
import { createRain } from './world/rain.ts';
import { createSharpness } from './world/sharpness.ts';
import { createWater, NOT_IN_MIRROR } from './world/water.ts';

// Every visit starts at the choice between the journey and the card. The page cannot scroll until one is made.
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const root = document.documentElement;
root.classList.add('choosing');
const ready = new Promise<void>((done) => document.addEventListener('house-ready', () => done(), { once: true }));

const phone = window.matchMedia('(pointer: coarse)').matches;
const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => calmQuery.matches;

// The page: one tall section for each chapter, with a screen pinned inside it.
const journeyElement = document.querySelector<HTMLElement>('#journey')!;
const pins: HTMLElement[] = [];
const sections = chapters.map((chapter) => {
  const section = el('section', `chapter ${chapter.id}`);
  section.id = chapter.id;
  section.style.setProperty('--screens', String(chapter.screens));
  section.setAttribute('aria-label', chapter.title);
  const pin = el('div', 'pin');
  section.append(pin);
  pins.push(pin);
  journeyElement.append(section);
  return section;
});
const scroll = createScroll(sections);
const place = (id: string) => chapters.findIndex((chapter) => chapter.id === id);
const travel = (id: string, at: number) => scroll.glide(place(id) + at, calm());

const sound = new Sound();
const home = el('a', 'corner home', `${initials[0]} & ${initials[1]}`);
home.href = '#';
home.setAttribute('aria-label', `${names}: back to the start`);
home.addEventListener('click', (event) => { event.preventDefault(); travel(chapters[0].id, 0); });
const soundButton = button('corner sound', '', () => soundButton.setAttribute('aria-pressed', String(sound.toggle())));
soundButton.setAttribute('aria-pressed', 'false');
const bars = el('span', 'bars');
bars.append(el('i'), el('i'), el('i'));
soundButton.append(bars, 'Sound');
const drops = el('nav', 'drops');
drops.setAttribute('aria-label', 'Chapters');
const marks = chapters.map((chapter, i) => {
  const mark = el('a');
  mark.href = `#${chapter.id}`;
  mark.setAttribute('aria-label', chapter.title);
  mark.addEventListener('click', (event) => { event.preventDefault(); travel(chapter.id, i ? 0.3 : 0); });
  drops.append(mark);
  return mark;
});
document.body.append(home, soundButton, drops);

// The world: one scene that is never swapped or faded.
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = NeutralToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const pictures = new LoadingManager();
const loaded = new Promise<void>((done) => { pictures.onLoad = done; });
const scene = new Scene();
const camera = new PerspectiveCamera(50, 1, 0.08, 1000);
camera.layers.enable(NOT_IN_MIRROR);
const kit = createKit(new TextureLoader(pictures));
const lamps = new Lamps(scene);
const day = createDay(renderer, scene, phone ? 1536 : 2048);
const water = createWater(scene, camera, phone ? 640 : 1024);
const tintFar = createFar(scene);
const { group: house, falling } = createHouse(kit);
const land = createLand(kit, phone);
const rainfall = createRain(phone ? 2600 : 5200);
rainfall.mesh.layers.set(NOT_IN_MIRROR);
falling.layers.set(NOT_IN_MIRROR);
scene.add(house, land, rainfall.mesh);

const shift = new Vector3();
const turn = new Vector2();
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

const begin = async () => {
  root.classList.add('waiting');
  await ready;
  root.classList.remove('waiting', 'choosing');
  travel('canoe', 0.35);
};

const guest = (new URLSearchParams(location.search).get('to') ?? '').trim().slice(0, 40);
const invitation = invitationCard(guest, () => { invitation.close(); void begin(); });
const openCard = () => {
  invitation.showModal();
  invitation.scrollTop = 0;
  // Nothing of the scene can be seen behind the card, so it rests until the card is closed.
  setTimeout(() => { if (invitation.open) renderer.setAnimationLoop(null); }, 700);
};
invitation.addEventListener('close', () => renderer.setAnimationLoop(frame));

const groups = chapters.map((chapter) => {
  const group = new Group();
  group.name = chapter.id;
  return group;
});
const plays: (((moment: Moment) => void) | undefined)[] = [];

const buildChapter = (index: number) => {
  const stage: Stage = {
    group: groups[index], pin: pins[index], camera, kit, lamps, water, sound, shift, turn, phone, narrow, calm, guest, travel, begin, openCard,
    upload: (texture) => renderer.initTexture(texture),
  };
  plays[index] = chapters[index].build(stage);
  scene.add(groups[index]);
};

const weatherAt = (journey: number) => {
  const next = WEATHER.findIndex(([at]) => at > journey);
  if (next <= 0) return next ? WEATHER.at(-1)! : WEATHER[0];
  const [a, b] = [WEATHER[next - 1], WEATHER[next]];
  const t = ramp(a[0], b[0], journey);
  return a.map((v, i) => mix(v, b[i], t));
};
const hours = [...chapters.map((chapter) => chapter.hour), END_HOUR];
/** Between these points the guest is in the yard or the house, and the water is far off or out of sight. */
const [INLAND, LAKESIDE] = [place('gate') + 0.62, place('mandapam') + 0.4];
const PHOTOS = place('veranda');

const timer = new Timer();
timer.connect(document);
const ahead = new Vector3();
let journey = scroll.read();
const glide = { value: journey, speed: 0 };
let seconds = 0;
let here = -1;
let frames = 0;
const look = { x: 0, y: 0 };

const frame = (now: number) => {
  timer.update(now);
  const dt = clamp(timer.getDelta(), 0, 0.1);
  seconds += dt;
  const target = scroll.read();
  // A spring turns the steps of a mouse wheel into one motion. It is softest along the photos.
  const along = ramp(PHOTOS - 0.05, PHOTOS + 0.12, journey) * (1 - ramp(PHOTOS + 0.9, PHOTOS + 1, journey));
  if (calm()) Object.assign(glide, { value: target, speed: 0 });
  else follow(glide, target, mix(12, 7.5, along), dt);
  journey = glide.value;

  const index = clamp(Math.floor(journey), 0, chapters.length - 1);
  const hour = mix(hours[index], hours[index + 1], journey - index);
  const [, rain, storm, wet] = weatherAt(journey);
  setFireTime(seconds);
  air.time.value = seconds;
  air.rain.value = rain;
  air.wet.value = wet;
  air.wind.value = calm() ? 0.25 : 0.55 + storm * 0.75;

  path.move(journey, camera);
  shift.set(0, 0, 0);
  turn.set(0, 0);
  chapters.forEach((chapter, i) => {
    const [before, after] = chapter.reach ?? [1, 1];
    groups[i].visible = journey > i - before && journey < i + 1 + after || journey > (chapter.again ?? Infinity);
    if (groups[i].visible) plays[i]?.({ p: journey - i, dt, time: seconds, hour });
  });
  camera.position.add(shift);
  camera.rotation.y += turn.x;
  camera.rotation.x += turn.y;
  if (!calm()) {
    look.x = ease(look.x, pointer.x, 3, dt);
    look.y = ease(look.y, pointer.y, 3, dt);
    camera.rotation.y -= look.x * 0.04;
    camera.rotation.x -= look.y * 0.025;
  }
  camera.updateMatrixWorld();
  camera.getWorldDirection(ahead).setY(0).normalize();

  renderer.toneMappingExposure = mix(1.32, 1.12, day.now.night);
  renderer.shadowMap.needsUpdate = frames++ % 3 === 0;
  day.update(hour, storm, camera.position, ahead, seconds);
  setPetalWorld(seconds, day.now.tint);
  kit.pane.emissiveIntensity = 0.1 + ramp(17.2, 19, hour) * 1.5 + storm * 0.45;
  tintFar(day.now, storm);
  rainfall.mesh.visible = rain > 0.01;
  rainfall.setTint(day.now.horizon);
  falling.visible = wet > 0.2 && journey < place('umbrellas') + 0.3;
  water.setPlain(journey < INLAND ? 0 : 1 - ramp(LAKESIDE, LAKESIDE + 0.35, journey));
  water.update(day.now);
  lamps.update(camera.position);
  sound.weather(rain, day.now.night);

  if (index !== here) {
    here = index;
    marks.forEach((mark, i) => {
      mark.classList.toggle('past', i < index);
      mark.classList.toggle('here', i === index);
    });
  }
  renderer.render(scene, camera);
  sharpness.watch(now, (size) => water.setMirror(size));
};

// The first screen plays at once. The other chapters are built behind the rain, one at a time.
buildChapter(0);
renderer.setAnimationLoop(frame);
void loadShared();
const pause = () => new Promise((done) => setTimeout(done, 0));
for (let i = 1; i < chapters.length; i++) {
  await pause();
  buildChapter(i);
  await renderer.compileAsync(groups[i], camera, scene);
}
await loaded;
scene.traverse((part) => {
  if (!(part instanceof Mesh)) return;
  for (const material of [part.material].flat()) for (const value of Object.values(material)) if (value instanceof Texture && value.image) renderer.initTexture(value);
});
root.classList.add('ready');
document.dispatchEvent(new Event('house-ready'));

if (import.meta.env.DEV) {
  // For testing: goes to a point of the journey and plays some seconds there, even in a hidden tab.
  const go = (at: number, play = 2) => {
    renderer.setAnimationLoop(null);
    root.classList.remove('choosing');
    scroll.glide(at, true);
    Object.assign(glide, { value: at, speed: 0 });
    let now = performance.now();
    for (let i = 0; i < play * 20; i++) frame((now += 50));
    renderer.setAnimationLoop(frame);
  };
  Object.assign(window, { p5: { scene, camera, renderer, chapters, house, land, water, day, go, at: () => journey, path: () => path } });
}
