import { Raycaster, Vector2, type Camera, type Intersection, type Object3D } from 'three';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

/**
 * Text that belongs to a stretch of a chapter. Its lines slide up into place and out again:
 * they are masked, never faded.
 */
export function caption(pin: HTMLElement, place: string, lines: [className: string, text: string][], from: number, to: number) {
  const block = el('div', `caption ${place}`);
  for (const [className, text] of lines) {
    const line = el(className.startsWith('title') ? 'h2' : 'p', `line ${className}`);
    line.append(el('span', '', text));
    block.append(line);
  }
  pin.append(block);
  return (p: number) => block.classList.toggle('on', p >= from && p < to);
}

export function button(className: string, text: string, press: () => void) {
  const element = el('button', className, text);
  element.type = 'button';
  element.addEventListener('click', press);
  return element;
}

export const show = (element: HTMLElement, on: boolean) => {
  if (element.classList.contains('on') !== on) {
    element.classList.toggle('on', on);
    element.inert = !on;
  }
};

const ray = new Raycaster();
const toView = (event: { clientX: number; clientY: number }) =>
  new Vector2((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2);

/** What lies under a point of the screen, nearest first. */
export function pick(event: { clientX: number; clientY: number }, camera: Camera, targets: Object3D[]): Intersection[] {
  ray.setFromCamera(toView(event), camera);
  return ray.intersectObjects(targets, false);
}

const isControl = (target: EventTarget | null) => target instanceof Element && target.closest('button, a, input, textarea, .card') !== null;

/** A short press that did not move, anywhere on the scene but its buttons and cards. */
export function onTap(pin: HTMLElement, tapped: (event: PointerEvent) => void) {
  let down: { x: number; y: number; at: number } | undefined;
  pin.addEventListener('pointerdown', (event) => {
    down = isControl(event.target) ? undefined : { x: event.clientX, y: event.clientY, at: event.timeStamp };
  });
  pin.addEventListener('pointerup', (event) => {
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 12 && event.timeStamp - down.at < 600) tapped(event);
    down = undefined;
  });
}

/** Sideways drags. Vertical swipes still scroll the page, because the pin only claims horizontal ones. */
export function onDrag(pin: HTMLElement, moved: (dx: number, dy: number, event: PointerEvent) => void, ended?: () => void) {
  let last: { x: number; y: number } | undefined;
  pin.addEventListener('pointerdown', (event) => {
    if (!isControl(event.target)) last = { x: event.clientX, y: event.clientY };
  });
  const end = () => {
    if (last) ended?.();
    last = undefined;
  };
  window.addEventListener('pointermove', (event) => {
    if (!last) return;
    moved(event.clientX - last.x, event.clientY - last.y, event);
    last = { x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

/** Where the mouse is, from -1 to 1 on each axis. Stays at the centre on touch screens. */
export const pointer = { x: 0, y: 0 };
window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
});
