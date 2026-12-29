import { $, $$, always, info, kept, root } from './dom.ts';
import { setUpLanguage } from './language.ts';
import { turnFigures } from './motion.ts';
import { setUpCover } from './opening.ts';
import { setUpGallery, setUpPlaces } from './places.ts';
import { setUpReply } from './reply.ts';
import { setUpStars } from './stars.ts';
import { setUpWhen, state } from './when.ts';

if (kept.get('still')) root.classList.add('still');
setUpCover();
const tell = setUpWhen();
setUpStars({ known: state() !== 'before', tell });
setUpPlaces();
setUpGallery();
setUpReply();
setUpLanguage();
turnFigures($$('.event .figure'));

/* Sound is off until someone asks for it, and stops when they leave the tab. */
const load = async () => (await import('./sound.ts')).music();
const sound = $('#sound');
let player: Awaited<ReturnType<typeof load>> | undefined;
const playing = () => sound.getAttribute('aria-pressed') === 'true';
always(() => sound.setAttribute('aria-label', playing() ? info.words.soundOff : info.words.soundOn));
sound.addEventListener('click', async () => {
  const on = !playing();
  sound.setAttribute('aria-pressed', String(on)); sound.setAttribute('aria-label', on ? info.words.soundOff : info.words.soundOn);
  player ??= await load();
  if (playing()) await player.on(); else player.off();
});
document.addEventListener('star', (event) => { if (player && playing()) player.star((event as CustomEvent<number>).detail); });
document.addEventListener('visibilitychange', () => { if (player && playing()) { if (document.hidden) player.off(); else void player.on(); } });

/* The turning sky and the other movements can be stopped on their own. */
const motion = $('#motion');
always(() => { const still = root.classList.contains('still'); motion.setAttribute('aria-pressed', String(still)); motion.textContent = still ? info.words.motionOn : info.words.motionOff; });
motion.addEventListener('click', () => { const still = root.classList.toggle('still'); kept.set('still', still ? '1' : null); motion.setAttribute('aria-pressed', String(still)); motion.textContent = still ? info.words.motionOn : info.words.motionOff; });
new IntersectionObserver(([entry]) => $('.sky').classList.toggle('past', !entry.isIntersecting)).observe($('.sky'));

/* The three links stay within reach, except where they would cover the form or the end of the page. */
const dock = $('#dock'), covered = new Set<Element>();
const watch = new IntersectionObserver((entries) => { for (const { target, isIntersecting } of entries) if (isIntersecting) covered.add(target); else covered.delete(target); dock.classList.toggle('away', covered.size > 0); }, { rootMargin: '-30% 0px 0px 0px' });
watch.observe($('#rsvp')); watch.observe($('.signature'));
