import { $, $$, calm, changed, root } from './dom.ts';

/**
 * Both languages come from one template, so the pieces of text are in the same order.
 * The words cross over where they stand; the place on the page, the answers in the form and the sound stay as they are.
 */
export function setUpLanguage() {
  let busy = false;
  document.addEventListener('click', async (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-language]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
    event.preventDefault();
    if (busy) return;
    busy = true;
    try {
      const answer = await fetch(link.href, { signal: AbortSignal.timeout(8000) });
      if (!answer.ok) throw new Error();
      const next = new DOMParser().parseFromString(await answer.text(), 'text/html');
      const [texts, others] = [$$('[data-t]'), [...next.querySelectorAll('[data-t]')]], [names, otherNames] = [$$('[data-a]'), [...next.querySelectorAll('[data-a]')]];
      if (texts.length !== others.length || names.length !== otherNames.length) throw new Error();
      if (next.documentElement.lang === 'hi') await Promise.all(['Gotu', 'Tiro Devanagari Hindi'].map((name) => document.fonts.load(`400 1em "${name}"`, 'आ'))).catch(() => {});

      const swap = () => {
        // Hindi and English lines have different lengths. What the guest was reading stays where it was.
        const reading = $$('#page h2, #page h3, #page h4, #page .field').find((each) => each.getBoundingClientRect().bottom > 0), top = reading?.getBoundingClientRect().top ?? 0;
        texts.forEach((text, i) => { text.innerHTML = others[i].innerHTML; });
        names.forEach((each, i) => { for (const name of each.dataset.a!.split(',')) each.setAttribute(name, otherNames[i].getAttribute(name) ?? ''); });
        root.lang = next.documentElement.lang; document.title = next.title;
        $('#wedding').textContent = next.querySelector('#wedding')!.textContent;
        changed();
        history.replaceState(null, '', new URL(answer.url).pathname + location.search + location.hash);
        if (reading && window.scrollY) window.scrollBy({ top: reading.getBoundingClientRect().top - top, behavior: 'instant' });
      };
      if (calm()) swap();
      // The browser holds a picture of the old words until the new ones are ready, and then lets one melt into the other.
      else if (document.startViewTransition) await document.startViewTransition(swap).finished;
      else {
        const stage = [$('#page'), $('#cover')], fade = (from: number, to: number, duration: number) => Promise.all(stage.map((each) => each.animate([{ opacity: from }, { opacity: to }], { duration, easing: 'ease-in-out', fill: 'forwards' }).finished));
        await fade(1, 0.001, 150);
        swap();
        await fade(0.001, 1, 240);
        stage.forEach((each) => each.getAnimations().forEach((animation) => animation.cancel()));
      }
      document.querySelector<HTMLElement>('a[data-language]')?.focus({ preventScroll: true });
    } catch { location.href = link.href; }
    busy = false;
  });
}
