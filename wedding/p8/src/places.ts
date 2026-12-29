import { $, $$, calm, el, info } from './dom.ts';
import { grow } from './motion.ts';

/** Copy buttons, and maps that load only when a guest asks for one. */
export function setUpPlaces() {
  const status = $('#copied');
  for (const button of $$('[data-copy]')) button.addEventListener('click', async () => {
    const address = $('address', button.closest('.venue')!).textContent!.trim();
    const worked = await navigator.clipboard?.writeText(address).then(() => true, () => false);
    const said = worked ? info.words.copied : info.words.copyFailed;
    button.textContent = said; status.textContent = said;
    setTimeout(() => { button.textContent = info.words.copy; status.textContent = ''; }, 2600);
  });
  for (const button of $$('[data-map]')) button.addEventListener('click', () => {
    const map = $('.map', button.closest('.venue')!), place = $('h3', button.closest('.venue')!).textContent!;
    button.setAttribute('aria-expanded', 'true');
    void grow(map, () => {
      const frame = el('iframe', { title: place, src: `https://www.google.com/maps?q=${encodeURIComponent(button.dataset.map!)}&output=embed`, referrerpolicy: 'no-referrer' });
      map.replaceChildren(frame, el('p', {}, info.words.mapNote));
      map.hidden = false; button.hidden = true;
      if (!calm()) frame.addEventListener('load', () => frame.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 400 }));
    });
    map.tabIndex = -1; map.focus({ preventScroll: true });
  });
}

/** Swipe, scroll, arrow keys, or the two buttons. */
export function setUpGallery() {
  const reel = document.querySelector<HTMLElement>('.reel');
  if (!reel) return;
  const [back, on] = $$<HTMLButtonElement>('[data-turn]'), photos = $$('figure', reel);
  let at = 0;
  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) at = photos.indexOf(entry.target as HTMLElement);
    back.disabled = at === 0; on.disabled = at === photos.length - 1;
  }, { root: reel, rootMargin: '0px -49% 0px -49%' });
  photos.forEach((photo) => watch.observe(photo));
  // All the photos are fetched and unpacked before the row is on the screen, so that a swipe never meets an empty card.
  new IntersectionObserver(([entry], seen) => { if (!entry.isIntersecting) return; seen.disconnect(); for (const image of $$<HTMLImageElement>('img', reel)) { image.loading = 'eager'; image.decode().catch(() => {}); } }, { rootMargin: '1200px 0px' }).observe(reel);
  const show = (photo: HTMLElement, behavior: ScrollBehavior) => reel.scrollTo({ left: photo.offsetLeft + photo.offsetWidth / 2 - reel.clientWidth / 2, behavior });
  const go = (step: number) => show(photos[Math.max(0, Math.min(photos.length - 1, at + step))], calm() ? 'instant' : 'smooth');
  // A wide screen has room on both sides, so it starts in the middle of the row.
  if (reel.clientWidth > photos[0].offsetWidth * 2.6) show(photos[Math.floor(photos.length / 2)], 'instant');
  back.addEventListener('click', () => go(-1)); on.addEventListener('click', () => go(1));
}
