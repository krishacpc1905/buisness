import './style.css';
import { Color, FogExp2, Mesh, CapsuleGeometry, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator, NoToneMapping, Scene, Vector3, WebGLRenderer, type Material, type Object3D, type SkinnedMesh, type Texture } from 'three';
import { createActor, type Actor } from './actors/actor.ts';
import { dressRig } from './actors/finish.ts';
import { HEROES, openPack, type Pack } from './actors/pack.ts';
import { loadRig, type Rig } from './actors/rig.ts';
import { createEffects } from './effects/effects.ts';
import { createFilm, createMirror } from './engine/film.ts';
import { clamp, ease } from './engine/math.ts';
import { createQuality, type Step } from './engine/quality.ts';
import { createScroll } from './engine/scroll.ts';
import { createShots } from './engine/shots.ts';
import { grime } from './engine/surface.ts';
import { button, el, onLevel, pick } from './ui/page.ts';
import { createFloor } from './worlds/floor.ts';
import { createHangar } from './worlds/hangar.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!, walk = document.querySelector<HTMLElement>('#walk')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const gate = el('div'); gate.id = 'gate'; gate.setAttribute('role', 'status');
const [gateText, gateBar] = [el('p', '', 'Opening the hangar'), el('i')];
gate.append(gateText, gateBar); document.body.append(gate);
const progress = (share: number, text?: string) => { gateBar.style.setProperty('--done', String(share)); if (text) gateText.textContent = text; };

// ---------------------------------------------------------------- stage
const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
renderer.info.autoReset = false;
const scene = new Scene(), camera = new PerspectiveCamera(34, 1, 0.08, 400);
scene.fog = new FogExp2(new Color('#33434b').multiplyScalar(0.75), 0.0135);
const film = createFilm(renderer, reduced), mirror = createMirror(renderer), floor = createFloor(mirror), hangar = createHangar(scene, reduced);
scene.add(floor.mesh);

const quality = createQuality(renderer.getContext() as WebGL2RenderingContext, touch, (step) => fit(step));
let width = 1, height = 1;
function fit(step: Step = quality.step) {
  width = document.documentElement.clientWidth; height = canvas.clientHeight || innerHeight;
  const ratio = Math.min(devicePixelRatio, step.sharp * (touch ? 1.9 : 1));
  renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
  const [w, h] = [width * ratio, height * ratio];
  film.size(w, h, step.samples, step.glow);
  if (step.mirror) mirror.size(w * step.mirror, h * step.mirror);
  floor.uniforms.uMirrored.value = step.mirror ? 1 : 0;
  hangar.lights.day.castShadow = true;
  if (hangar.lights.key.castShadow !== step.second) { hangar.lights.key.castShadow = step.second; }
  for (const light of [hangar.lights.day, hangar.lights.key]) if (light.shadow.mapSize.x !== step.shadow) { light.shadow.mapSize.set(step.shadow, step.shadow); light.shadow.map?.dispose(); light.shadow.map = null; }
  camera.aspect = width / height;
  hangar.mote.uniforms.uSize.value = h;
}
addEventListener('resize', () => fit());

/** Lets every surface pick up the hall's own light. */
function catchLight() {
  const maker = new PMREMGenerator(renderer);
  floor.uniforms.uMirrored.value = 0; hangar.lights.day.castShadow = hangar.lights.key.castShadow = false;
  const { texture } = maker.fromScene(scene, 0, 0.1, 300, { position: new Vector3(0, 2.2, 1.5) });
  scene.environment = texture; scene.environmentIntensity = 0.62;
  maker.dispose();
  return texture;
}

// ---------------------------------------------------------------- words
const { sections, notes } = createShots.page(walk);
const scroll = createScroll(sections);
const shots = createShots(camera, reduced);

let actor: Actor | undefined, effects: ReturnType<typeof createEffects> | undefined, glow = (_: number) => {};
const touchable = new Mesh(new CapsuleGeometry(0.42, 1.2, 4, 10).translate(0, 1.02, 0), new MeshBasicMaterial({ visible: false }));

const panel = el('div'), stats = el('dl'); panel.id = 'panel'; stats.id = 'stats';
panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Actions');
const cast = el('div'), news = el('p'), dip = el('div'); cast.id = 'cast'; news.id = 'news'; dip.id = 'dip';
cast.setAttribute('role', 'group'); cast.setAttribute('aria-label', 'Choose a hero'); news.setAttribute('role', 'status');
document.body.append(cast, panel, stats, dip, news);

function controls(who: Actor, left: AbortSignal) {
  panel.replaceChildren();
  const act = (text: string, press: () => void) => { const b = button('act', text, press); panel.append(b); return b; };
  const [walking, running] = [act('Walk', () => who.circle(false)), act('Run', () => who.circle(true))];
  const jump = act('Jump', who.jump), fly = who.flies ? act('Fly', who.fly) : undefined;
  const moves = who.moves.map((move) => [move.id, act(move.label, () => who.act(move.id))] as const);
  const open = button('plain', 'Frame rate', () => { const on = stats.classList.toggle('on'); open.setAttribute('aria-pressed', String(on)); });
  open.setAttribute('aria-pressed', String(stats.classList.contains('on'))); panel.append(open);
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const n = Number(event.key), all = panel.querySelectorAll<HTMLButtonElement>('.act');
    if (n >= 1 && n <= all.length) all[n - 1].click();
  }, { signal: left });
  return () => {
    const up = who.mode === 'takeoff' || who.mode === 'flight';
    walking.setAttribute('aria-pressed', String(who.going === 'walk')); running.setAttribute('aria-pressed', String(who.going === 'run'));
    if (fly && fly.textContent !== (up ? 'Land' : 'Fly')) fly.textContent = up ? 'Land' : 'Fly';
    walking.disabled = running.disabled = jump.disabled = up;
    for (const [id, b] of moves) {
      const { label, undo } = who.moves.find((move) => move.id === id)!, text = undo && who.aloft ? undo : label;
      if (b.textContent !== text) b.textContent = text;
      b.setAttribute('aria-pressed', String(who.busy === id));
    }
  };
}
let refresh = () => {};

// ---------------------------------------------------------------- who is on stage
interface Guest { id: string; pack: Pack; rig: Rig }
const bring = async (id: string): Promise<Guest> => { const { pack, base } = await openPack(id); return { id, pack, rig: await loadRig(pack, base, quality.light) }; };
let hall: Texture, leave = () => {}, wanted = '', shown = '';

/** Frees what a character held on the graphics card. Textures shared with the hall stay. */
function discard(...roots: Object3D[]) {
  scene.remove(...roots);
  for (const root of roots) root.traverse((node) => {
    const mesh = node as SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose(); mesh.skeleton?.dispose();
    for (const material of [mesh.material].flat() as Material[]) {
      if (!material.userData.uniforms) for (const value of Object.values(material)) if (value?.isTexture && value !== hall) value.dispose();
      material.dispose();
    }
  });
}

/** Puts a loaded character on stage in place of the one before, and gives the page its words and actions. */
function present({ id, pack, rig }: Guest, shine: (level: number) => void) {
  const before = actor, gone = new AbortController();
  effects?.dispose(); leave();
  effects = createEffects(scene, hangar.place.mark, pack.glow, floor.uniforms, reduced, pack.lamp);
  actor = createActor(rig, pack, hangar.place, effects.cue); glow = shine;
  if (before) { const at = hangar.place.open(before.at.clone()); discard(before.object, ...before.cloths); actor.place(at.x, at.z, Math.atan2(camera.position.x - at.x, camera.position.z - at.z)); }
  scene.add(actor.object, ...actor.cloths);
  leave = () => gone.abort();
  refresh = controls(actor, gone.signal); refresh();
  createShots.say(notes, pack);
  canvas.setAttribute('aria-label', `${pack.name}, ${pack.about ?? 'a character'}, in a large hangar`);
  shown = id; document.title = `${pack.name} in the P6 hangar`;
  document.documentElement.style.setProperty('--accent', pack.accent ?? '#e2642a');
  for (const b of cast.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.id === id));
}

const settled = () => { dip.classList.remove('on'); for (const b of cast.querySelectorAll('button')) b.classList.remove('coming'); };

/** Changes the character. The one on stage keeps going until the next is ready; the last one asked for wins. */
async function change(id: string) {
  if (wanted === id) return;
  wanted = id; settled();
  if (id === shown) return;
  cast.querySelector(`[data-id="${id}"]`)?.classList.add('coming');
  let guest: Guest | undefined;
  try {
    guest = await bring(id);
    const shine = dressRig(guest.rig, guest.pack, hall);
    await renderer.compileAsync(guest.rig.scene, camera, scene);
    if (wanted !== id) return discard(guest.rig.scene);
    dip.classList.add('on');
    await new Promise((done) => setTimeout(done, reduced ? 0 : 240));
    if (wanted !== id) return discard(guest.rig.scene);
    present(guest, shine);
    const url = new URL(location.href); url.searchParams.set('cast', id); history.replaceState(null, '', url);
    news.textContent = `${guest.pack.name} is on stage`; last = 0; quality.restart();
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  } catch (error) {
    console.error(error);
    if (wanted !== id) return;
    wanted = shown; news.classList.add('on'); setTimeout(() => news.classList.remove('on'), 6000);
    news.textContent = `${HEROES.find((hero) => hero.id === id)?.name ?? id} could not be loaded. Press the name to try again.`;
  }
  if (wanted === shown) settled();
}
for (const { id, name, role } of HEROES) { const b = button('hero', '', () => { void change(id); }); b.dataset.id = id; b.append(el('b', '', name), ' ', el('span', '', role)); b.setAttribute('aria-pressed', 'false'); cast.append(b); }

// ---------------------------------------------------------------- hands
let held: { id: number; x: number; y: number; at: number; moved: number; mouse: boolean } | undefined;
canvas.addEventListener('pointerdown', (event) => { if (event.button) return; held = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, moved: 0, mouse: event.pointerType === 'mouse' }; if (held.mouse) canvas.setPointerCapture(event.pointerId); });
canvas.addEventListener('pointermove', (event) => {
  if (held?.id !== event.pointerId) return;
  const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
  held.x = event.clientX; held.y = event.clientY; held.moved += Math.hypot(dx, dy);
  if (held.moved < 6) return;
  canvas.classList.add('held');
  // On a touch screen up and down stays with the page, so only sideways movement turns the camera.
  shots.turn(dx / width, held.mouse ? dy / height : 0);
});
const release = (event: PointerEvent) => {
  if (held?.id !== event.pointerId) return;
  if (event.type === 'pointerup' && held.moved < 10 && event.timeStamp - held.at < 500 && actor) {
    touchable.position.copy(actor.at); touchable.updateMatrixWorld();
    const spot = onLevel(event, camera, 0);
    if (pick(event, camera, [touchable]).length) actor.startle();
    else if (spot && spot.distanceTo(actor.at) < 40) actor.goTo(spot);
  }
  held = undefined; canvas.classList.remove('held');
};
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

// ---------------------------------------------------------------- each frame
const focus = new Vector3(0, 1.1, -3);
let time = 0, last = 0, tick = 0, work = 0;
function frame(dt: number) {
  time += dt;
  if (actor && effects) {
    actor.update(dt, camera.position);
    effects.update(dt, actor, camera, height * renderer.getPixelRatio());
    focus.copy(actor.focus); glow(effects.glow);
    actor.feet.forEach((foot, i) => floor.uniforms.uFeet.value[i].set(foot.x, foot.z + 0.05, foot.y - 0.1, 0));
  }
  const journey = scroll.read();
  shots.update(dt, journey, focus, actor?.airborne ?? 0, effects?.shake ?? 0, time);
  notes.forEach((note, i) => note.classList.toggle('on', Math.round(journey) === i && !gate.isConnected));
  hangar.update(time, focus);
  renderer.info.reset();
  if (quality.step.mirror) { floor.mesh.visible = false; mirror.draw(scene, camera); floor.mesh.visible = true; }
  film.draw(scene, camera, time, effects?.flash ?? 0);
}
function report() {
  const { usual, worst } = quality.frame, { render, memory } = renderer.info;
  const rows = { 'Frames a second': usual ? Math.round(1000 / usual) : 0, 'Usual frame': `${usual.toFixed(1)} ms`, 'Slow frames': `${worst.toFixed(1)} ms`, 'Page work': `${work.toFixed(1)} ms`, Triangles: render.triangles.toLocaleString('en'), 'Draw calls': render.calls, Textures: memory.textures, Quality: quality.step.name, 'Drawn at': `${canvas.width} × ${canvas.height}` };
  stats.replaceChildren(...Object.entries(rows).flatMap(([name, value]) => [el('dt', '', name), el('dd', '', String(value))]));
}
function run() {
  renderer.setAnimationLoop((now) => {
    const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016;
    last = now;
    const began = performance.now();
    frame(dt);
    work = ease(work, performance.now() - began, 4, dt);
    quality.watch(now);
    if ((tick = (tick + 1) % 12) === 0) { refresh(); if (stats.classList.contains('on')) report(); }
  });
}
document.addEventListener('visibilitychange', () => { last = 0; quality.restart(); });

async function start() {
  fit(); progress(0.15);
  wanted = new URLSearchParams(location.search).get('cast') ?? HEROES[0].id;
  const loading = bring(wanted);
  await new Promise<void>((done) => { if (grime.image) return done(); const wait = setInterval(() => { if (grime.image) { clearInterval(wait); done(); } }, 30); setTimeout(done, 4000); });
  progress(0.45);
  hall = catchLight(); fit();
  const guest = await loading;
  progress(0.75, 'Suiting up');
  present(guest, dressRig(guest.rig, guest.pack, hall));
  // It comes in from the open door.
  actor!.place(0.6, -15, 0); actor!.goTo(new Vector3(0, 0, 0), false);
  frame(0.016); await renderer.compileAsync(scene, camera); frame(0.016);
  progress(1);
  run();
  gate.classList.add('gone'); panel.classList.add('on'); cast.classList.add('on');
  setTimeout(() => gate.remove(), reduced ? 0 : 500);
}
start().catch((error: Error) => { progress(0, `The character could not be loaded. ${error.message}. Reload the page to try again.`); console.error(error); });

if (import.meta.env.DEV) Object.assign(window, {
  p6: {
    scene, camera, renderer, hangar, change, floor, quality, shots, scroll, get actor() { return actor; }, get effects() { return effects; },
    /** Goes to a stop of the scroll and settles there. */
    async see(stop: number, seconds = 1.5) { scroll.glide(stop, true); await new Promise((r) => setTimeout(r, 60)); this.go(seconds, 1 / 30); await new Promise((r) => setTimeout(r, 420)); this.go(0.03, 1 / 30); await new Promise((r) => setTimeout(r, 80)); return actor?.mode; },
    /** Runs the scene forward by hand, for checking a moment without waiting for it. */
    go(seconds: number, step = 1 / 60) { renderer.setAnimationLoop(null); for (let t = 0; t < seconds; t += step) frame(step); report(); return actor?.mode; }, run,
  },
});
