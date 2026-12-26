import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import './style.css';
import { Group, Mesh, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Texture, Timer, Vector2, Vector3, WebGLRenderer } from 'three';
import { chapters, END_HOUR } from './chapters/index.ts';
import type { Moment, Stage } from './chapters/types.ts';
import { createCameraPath } from './journey/path.ts';
import { createScroll } from './journey/scroll.ts';
import { setFireTime } from './kit/fire.ts';
import { Lamps } from './kit/lamps.ts';
import { createKit, createReflections } from './kit/materials.ts';
import { clamp, ease, follow, mix, ramp } from './kit/math.ts';
import { createDrift, setPetalWorld } from './kit/petals.ts';
import { loadShared } from './ui/api.ts';
import { invitationCard } from './ui/invitation.ts';
import { button, el, pointer } from './ui/page.ts';
import { Sound } from './ui/sound.ts';
import { initials, names } from './wedding.ts';
import { createDay } from './world/day.ts';
import { createHills } from './world/hills.ts';
import { createLake, NOT_IN_MIRROR } from './world/lake.ts';
import { createPalace } from './world/palace.ts';
import { createSharpness } from './world/sharpness.ts';

// Every visit starts at the choice between the journey and the card. The page cannot scroll until one is made.
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const root = document.documentElement;
root.classList.add('choosing');
const ready = new Promise<void>((done) => document.addEventListener('palace-ready', () => done(), { once: true }));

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
const travel = (id: string, at: number) => scroll.glide(chapters.findIndex((chapter) => chapter.id === id) + at, calm());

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
const wick = el('nav', 'wick');
wick.setAttribute('aria-label', 'Chapters');
const beads = chapters.map((chapter) => {
  const bead = el('a');
  bead.href = `#${chapter.id}`;
  bead.setAttribute('aria-label', chapter.title);
  bead.addEventListener('click', (event) => { event.preventDefault(); travel(chapter.id, chapter.id === 'opening' ? 0 : 0.3); });
  wick.append(bead);
  return bead;
});
document.body.append(home, soundButton, wick);

// The world: one scene that is never swapped or faded.
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = NeutralToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new Scene();
scene.environment = createReflections(renderer);
const camera = new PerspectiveCamera(50, 1, 0.08, 1000);
camera.layers.enable(NOT_IN_MIRROR);
const kit = createKit();
const lamps = new Lamps(scene);
const day = createDay(scene, phone ? 1536 : 2048);
const lake = createLake(scene, camera, phone ? 768 : 1024);
const tintHills = createHills(scene);
const palace = createPalace(kit);
scene.add(palace);
const drift = createDrift(phone ? 110 : 220, ['#f28a12', '#e2470f', '#c9142c', '#f5b52a']);
drift.layers.set(NOT_IN_MIRROR);
scene.add(drift);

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
  travel('boat', 0.35);
};

const guest = (new URLSearchParams(location.search).get('to') ?? '').trim().slice(0, 40);
const invitation = invitationCard(guest, {
  journey: () => { invitation.close(); void begin(); },
  reply: async () => {
    root.classList.add('waiting');
    await ready;
    root.classList.remove('waiting', 'choosing');
    const at = chapters.findIndex((chapter) => chapter.id === 'reply') + 0.4;
    scroll.glide(at, true);
    Object.assign(glide, { value: at, speed: 0 });
    invitation.close();
  },
});
const openCard = () => {
  invitation.showModal();
  invitation.scrollTop = 0;
  // Nothing of the palace can be seen behind the card, so it rests until the card is closed.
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
    group: groups[index], pin: pins[index], camera, palace, kit, lamps, sound, shift, turn, narrow, calm, guest, travel, begin, openCard,
    upload: (texture) => renderer.initTexture(texture),
  };
  plays[index] = chapters[index].build(stage);
  scene.add(groups[index]);
};

const daylight = chapters.flatMap((chapter, i) => (chapter.daylight ?? []).map(([at, amount]) => [i + at, amount]));
const daylightAt = (journey: number) => {
  const next = daylight.findIndex(([at]) => at > journey);
  if (next === 0) return 1;
  if (next === -1) return daylight.at(-1)![1];
  const [a, b] = [daylight[next - 1], daylight[next]];
  return mix(a[1], b[1], (journey - a[0]) / (b[0] - a[0]));
};
const hours = [...chapters.map((chapter) => chapter.hour), END_HOUR];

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
  // A spring turns the steps of a mouse wheel into one motion. It is softest in the hall of photos.
  const hall = ramp(3.95, 4.12, journey) * (1 - ramp(4.88, 5, journey));
  if (calm()) Object.assign(glide, { value: target, speed: 0 });
  else follow(glide, target, mix(13, 8, hall), dt);
  journey = glide.value;

  const index = clamp(Math.floor(journey), 0, chapters.length - 1);
  const hour = mix(hours[index], hours[index + 1], journey - index);
  setFireTime(seconds);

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
    camera.rotation.y -= look.x * 0.045;
    camera.rotation.x -= look.y * 0.025;
  }
  camera.updateMatrixWorld();
  camera.getWorldDirection(ahead).setY(0).normalize();

  const light = daylightAt(journey);
  // The rooms stand on their own, so the rest of the palace is skipped from inside them.
  palace.visible = journey < 3.3 || journey > 4.93;
  renderer.shadowMap.needsUpdate = light > 0.12 && frames++ % 3 === 0;
  day.update(hour, camera.position, ahead, light, seconds);
  setPetalWorld(seconds, day.now.tint);
  kit.pane.emissiveIntensity = ramp(17.6, 19.2, hour) * 1.5;
  tintHills(day.now, 1 - ramp(6.6, 8.3, hour));
  lake.setVisible(light > 0.3);
  lake.update(day.now, seconds);
  const { z = 0, wake = 0 } = groups[1].userData;
  lake.setBoat(0, z, groups[1].visible ? wake : 0);
  drift.visible = light > 0.55 && day.now.night < 0.6;
  lamps.update(camera.position);

  if (index !== here) {
    here = index;
    beads.forEach((bead, i) => {
      bead.classList.toggle('past', i < index);
      bead.classList.toggle('here', i === index);
    });
  }
  renderer.render(scene, camera);
  sharpness.watch(now, (size) => lake.setMirror(size));
};

// The opening plays at once. The other chapters are built behind the haze, one at a time.
buildChapter(0);
renderer.setAnimationLoop(frame);
void loadShared();
const pause = () => new Promise((done) => setTimeout(done, 0));
for (let i = 1; i < chapters.length; i++) {
  await pause();
  buildChapter(i);
  await renderer.compileAsync(groups[i], camera, scene);
  groups[i].traverse((part) => {
    if (!(part instanceof Mesh)) return;
    for (const material of [part.material].flat()) for (const value of Object.values(material)) if (value instanceof Texture && value.image) renderer.initTexture(value);
  });
}
root.classList.add('ready');
document.dispatchEvent(new Event('palace-ready'));

if (import.meta.env.DEV) {
  // For testing: goes to a point of the journey and plays some seconds there, even in a hidden tab.
  const go = (at: number, play = 2) => {
    renderer.setAnimationLoop(null);
    scroll.glide(at, true);
    Object.assign(glide, { value: at, speed: 0 });
    let now = performance.now();
    for (let i = 0; i < play * 20; i++) frame((now += 50));
    renderer.setAnimationLoop(frame);
  };
  Object.assign(window, { p4: { scene, camera, renderer, chapters, palace, go, at: () => journey, path: () => path } });
}
