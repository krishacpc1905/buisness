import { moon } from '../../content/moon.ts';
import { clock, closes, format, inOrder, longDate, longDay, moment, primaryOf, say, timesOf, venueOf } from '../../content/time.ts';
import type { Text, Wedding, WeddingEvent } from '../../content/types.ts';
import { fill, LANGUAGE_NAMES, wordsFor } from '../../content/words.ts';
import type { Place, Theme } from '../theme.ts';
import { dayInStars, figure, inkDay, phase } from './figures.ts';

const h = (text: string | number) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const digits = (phone: string) => phone.replace(/[^\d+]/g, '');
const luna = (more = '') => `<img src="/art/moon.webp" alt="" width="1000" height="1000" decoding="async" draggable="false" ${more}>`;

/**
 * Written in the Stars: an eclipse that parts, the sky behind it, the horizon under the sky, and the salt desert the guests are asked to.
 * Whatever differs between languages carries data-t (its contents) or data-a (the attributes named),
 * in the same order in every language, so that the page can change language without loading again.
 */
function body(wedding: Wedding, { lang, here, others, demo }: Place) {
  const w = wordsFor(lang, demo), zone = wedding.timezone;
  const t = (text: Text) => h(say(text, lang));
  const names = wedding.couple.map((person) => say(person.name, lang));
  const events = inOrder(wedding), main = primaryOf(wedding), mainTimes = timesOf(main, wedding);
  const lengths = wedding.languages.map((each) => wedding.couple.map((person) => [...say(person.name, each)].length));
  const sizes = `--letters:${Math.max(...lengths.flat())};--both:${Math.max(...lengths.map(([a, b]) => a + b))}`;
  const days = [...Map.groupBy(events, (event) => event.start.slice(0, 10)).entries()];
  const hours = (event: WeddingEvent) => { const { start, end } = timesOf(event, wedding); return `${clock(start, zone, lang)} ${w.to} ${clock(end, zone, lang)}`; };
  const written = dayInStars(Number(format(mainTimes.start, zone, 'en', { day: 'numeric' })));

  /** The day, and the moon as it will be at nine that evening. */
  const day = (date: string) => { const at = moment(`${date}T21:00`, zone), { lit, growing } = moon(at); return `${phase(lit, growing)}<span>${h(longDay(at, zone, lang))}</span> <small>${h(fill(w.moon, { n: Math.round(lit * 100) }))}</small>`; };

  const event = (each: WeddingEvent) => {
    const venue = venueOf(each, wedding);
    return `
      <li class="event" id="event-${each.id}">
        <div class="figure" aria-hidden="true">${figure(each.stamp)}</div>
        <svg class="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M88 0 22 46 88 100"/></svg><i class="node" aria-hidden="true"></i>
        <div class="title"><h4 data-t>${t(each.title)}</h4><p class="hours" data-t><time datetime="${new Date(timesOf(each, wedding).start).toISOString()}">${h(hours(each))}</time></p><p data-t>${t(venue.name)}</p></div>
        <div class="about">
          <p data-t>${t(each.line)}</p>
          <dl>${each.attire ? `<div><dt data-t>${h(w.wear)}</dt><dd><span data-t>${t(each.attire.text)}</span><span class="cloths" aria-hidden="true">${each.attire.colours.map((colour) => `<i style="background:${h(colour)}"></i>`).join('')}</span></dd></div>` : ''}
          ${each.pickup ? `<div><dt data-t>${h(w.bus)}</dt><dd data-t>${t(each.pickup)}</dd></div>` : ''}</dl>
          <p class="links"><a class="link" href="${h(venue.map)}" target="_blank" rel="noopener noreferrer" data-t data-a="aria-label" aria-label="${h(`${w.getThere}: ${say(each.title, lang)}, ${say(venue.name, lang)}`)}">${h(w.getThere)}</a>
          <a class="link" href="${here}${each.id}.ics" data-t data-a="href,aria-label" aria-label="${h(`${w.addOne}: ${say(each.title, lang)}`)}">${h(w.addOne)}</a></p>
        </div>
      </li>`;
  };

  const venue = (place: Wedding['venues'][number]) => `
      <li class="venue">
        <h3 data-t>${t(place.name)}</h3>
        <p class="for" data-t>${h(fill(w.at, { events: new Intl.ListFormat(lang === 'hi' ? 'hi' : 'en-GB', { type: 'conjunction' }).format(events.filter((each) => each.venue === place.id).map((each) => say(each.title, lang))) }))}</p>
        <address data-t>${t(place.address)}</address>
        <p class="links"><a class="link" href="${h(place.map)}" target="_blank" rel="noopener noreferrer" data-t data-a="aria-label" aria-label="${h(`${w.getThere}: ${say(place.name, lang)}`)}">${h(w.getThere)}</a>
        <button class="link needs-script" type="button" data-copy data-t>${h(w.copy)}</button>
        <button class="link needs-script" type="button" data-map="${h(place.find)}" aria-expanded="false" data-t>${h(w.showMap)}</button></p>
        <div class="map" hidden></div>
      </li>`;

  const data = {
    slug: wedding.slug, lang, words: w, zone, closes: closes(wedding), maxParty: wedding.rsvp.maxParty, names, demo,
    main: { title: say(main.title, lang), ...mainTimes, time: clock(mainTimes.start, zone, lang), venue: say(venueOf(main, wedding).name, lang), map: venueOf(main, wedding).map },
    ends: Math.max(...events.map((each) => timesOf(each, wedding).end)),
    events: Object.fromEntries(events.map((each) => [each.id, say(each.title, lang)])),
  };

  return `
<div class="tools">
  ${others.map((other) => `<a class="tool" lang="${other.lang}" hreflang="${other.lang}" href="${other.href}" data-language data-t data-a="lang,hreflang,href">${LANGUAGE_NAMES[other.lang]}</a>`).join('')}
  <button class="tool needs-script" type="button" id="sound" aria-pressed="false" data-t>${h(w.sound)}</button>
</div>

<section class="cover needs-script" id="cover" data-a="aria-label" aria-label="${h(w.invite)}" style="${sizes}">
  <div class="disc" aria-hidden="true">${luna('fetchpriority="high"')}<div class="umbra" data-t><b>${h(names[0])}</b> <small>${h(w.weds)}</small> <b>${h(names[1])}</b></div></div>
  <div class="half left" aria-hidden="true"></div><div class="half right" aria-hidden="true"></div><i class="rim left" aria-hidden="true"></i><i class="rim right" aria-hidden="true"></i>
  <p class="sr" data-t>${h(`${w.invite}: ${names.join(` ${w.weds} `)}`)}</p>
  <div class="start"><button class="press" type="button" id="open" data-t>${h(w.open)}</button><a class="link" id="straight" href="#events" data-t>${h(w.details)}</a></div>
  <button class="link" type="button" id="skip" hidden data-t>${h(w.skip)}</button>
</section>

<main id="page" style="${sizes}">
  <div class="above" id="above">
    <div class="sky" aria-hidden="true"><div class="milky"></div><div class="far"></div><div class="near"></div>${'<i class="glint"></i>'.repeat(7)}<i class="meteor"></i><i class="meteor"></i></div>
    <section class="hero" id="top">
      <div class="moon" aria-hidden="true"><i class="halo"></i>${luna('fetchpriority="high"')}</div>
      <div class="names">
        <p class="together" data-t>${h(w.together)}</p>
        <h1 tabindex="-1" data-t><span>${h(names[0])}</span> <small><i></i>${h(w.weds)}<i></i></small> <span>${h(names[1])}</span></h1>
        <div class="families">${wedding.couple.map((person) => `<p data-t>${t(person.family)}</p>`).join('')}</div>
      </div>
      <p class="welcome" data-t>${t(wedding.welcome)}</p>
    </section>

    <section class="date" id="date">
      <h2 id="date-title" data-t>${h(w.saved)}</h2>
      <div class="dial" data-stars="${h(JSON.stringify(written))}">
        <i class="halo" aria-hidden="true"></i>
        <div class="face" aria-hidden="true">${luna()}<i class="umbra"></i></div>
        ${inkDay(written)}
        <p class="when" data-t><span>${h(format(mainTimes.start, zone, lang, { weekday: 'long' }))}</span> <strong class="sr">${h(format(mainTimes.start, zone, lang, { day: 'numeric' }))}</strong> <span>${h(format(mainTimes.start, zone, lang, { month: 'long' }))} ${h(format(mainTimes.start, zone, lang, { year: 'numeric' }))}</span></p>
        <div class="chart" aria-hidden="true" hidden></div>
      </div>
      <div class="after-dial">
        <div class="asking" hidden><p data-t>${h(w.starsHint)}</p><button class="link" type="button" id="reveal" data-t>${h(w.reveal)}</button></div>
        <div class="known">
          <div class="count needs-script"><p id="count-title"></p><dl role="timer" aria-labelledby="count-title">${(['days', 'hours', 'minutes', 'seconds'] as const).map((unit) => `<div><dd data-unit="${unit}">0</dd><dt data-t>${h(w[unit])}</dt></div>`).join('')}</dl></div>
          <p class="day-line" hidden></p>
          <p><a class="press" id="day-link" href="${here}${main.id}.ics" data-t data-a="href">${h(w.addDate)}</a></p>
        </div>
      </div>
    </section>
    <div class="land" aria-hidden="true"></div>
  </div>

  <section class="earth schedule" id="events">
    <h2 data-t>${h(days.length === 3 ? w.scheduleTitle : w.scheduleTitleOther)}</h2>
    <p class="note" data-t>${h(fill(w.zone, { city: say(wedding.city, lang) }))} <a href="${here}all.ics">${h(w.addAll)}</a></p>
    ${days.map(([date, list]) => `<h3 class="day" data-t>${day(date)}</h3><ol class="events">${list.map(event).join('')}</ol>`).join('')}
  </section>

  <section class="earth venues" id="directions">
    <i class="pin" aria-hidden="true"></i>
    <h2 data-t>${h(w.venuesTitle)}</h2>
    <ul>${wedding.venues.map(venue).join('')}</ul>
    <p class="sr" role="status" id="copied"></p>
  </section>

  ${wedding.photos.length ? `<section class="earth gallery" id="photos">
    <h2 data-t>${h(w.galleryTitle)}</h2>
    <div class="reel" tabindex="0" role="group" data-a="aria-label" aria-label="${h(w.galleryTitle)}">${wedding.photos.map((photo, i) => `
      <figure><img src="/photos/${h(photo.file)}" width="900" height="1200" loading="lazy" decoding="async" draggable="false" data-a="alt" alt="${t(photo.alt)}"><figcaption data-t>${photo.caption ? t(photo.caption) : ''}${photo.credit ? ` <small>${h(photo.credit)}</small>` : ''}<span class="sr"> ${h(fill(w.photoOf, { n: i + 1, all: wedding.photos.length }))}</span></figcaption></figure>`).join('')}
    </div>
    <p class="turn needs-script"><button class="link" type="button" data-turn="-1" data-t>${h(w.previous)}</button> <button class="link" type="button" data-turn="1" data-t>${h(w.next)}</button></p>
  </section>` : ''}

  ${wedding.travel || wedding.gifts ? `<section class="earth travel" id="travel">
    ${wedding.travel ? `<h2 data-t>${h(w.travelTitle)}</h2>
    ${wedding.travel.arrive ? `<h3 data-t>${h(w.arriving)}</h3><p data-t>${t(wedding.travel.arrive)}</p>` : ''}
    ${wedding.travel.hotels.length ? `<h3 data-t>${h(w.staying)}</h3><dl class="hotels">${wedding.travel.hotels.map((hotel) => `<div><dt data-t>${t(hotel.name)}</dt><dd data-t>${t(hotel.note)}</dd></div>`).join('')}</dl>` : ''}` : ''}
    ${wedding.gifts ? `<h3 data-t>${h(w.giftsTitle)}</h3><p data-t>${t(wedding.gifts)}</p>` : ''}
  </section>` : ''}

  <section class="rsvp" id="rsvp">
    <div id="reply">
      <h2 data-t>${h(w.replyTitle)}</h2>
      <p id="reply-by" data-t>${h(fill(w.replyBy, { date: longDate(closes(wedding), zone, lang) }))}</p>
      <noscript><p>${h(w.noScript)}</p></noscript>
      <div class="stage needs-script" id="stage">
        <form id="reply-form" tabindex="-1" novalidate data-a="aria-label" aria-label="${h(w.reply)}">
          <div class="field"><label for="guest-name" data-t>${h(w.name)}</label><p class="hint" id="name-hint" data-t>${h(w.nameHint)}</p>
            <input id="guest-name" name="name" autocomplete="name" maxlength="80" required aria-describedby="name-hint name-wrong"><p class="wrong" id="name-wrong" hidden></p></div>
          <fieldset class="field" aria-describedby="attending-wrong"><legend data-t>${h(w.coming)}</legend>
            <div class="choices"><label class="choice"><input type="radio" name="attending" value="yes" required><i aria-hidden="true"></i><span data-t>${h(w.yes)}</span></label><label class="choice"><input type="radio" name="attending" value="no"><i aria-hidden="true"></i><span data-t>${h(w.no)}</span></label></div><p class="wrong" id="attending-wrong" hidden></p></fieldset>
          <div class="if-yes" id="if-yes" hidden>
            <div class="field"><label for="party" data-t>${h(w.party)}</label>
              <div class="stepper"><button type="button" data-step="-1" data-a="aria-label" aria-label="${h(w.fewer)}">&minus;</button><input id="party" name="party" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="1" aria-describedby="party-wrong"><button type="button" data-step="1" data-a="aria-label" aria-label="${h(w.more)}">+</button></div><p class="wrong" id="party-wrong" hidden></p></div>
            <fieldset class="field" aria-describedby="events-wrong"><legend data-t>${h(w.which)}</legend>
              <div class="picks">${events.map((each) => `<label class="choice"><input type="checkbox" name="events" value="${each.id}"><i aria-hidden="true"></i><span data-t>${t(each.title)}<small>${h(format(timesOf(each, wedding).start, zone, lang, { weekday: 'short', day: 'numeric', month: 'short' }))}, ${h(clock(timesOf(each, wedding).start, zone, lang))}</small></span></label>`).join('')}</div><p class="wrong" id="events-wrong" hidden></p></fieldset>
          </div>
          <div class="field"><label for="message" data-t>${h(w.message)} <small>${h(w.optional)}</small></label><textarea id="message" name="message" rows="3" maxlength="600" aria-describedby="message-note"></textarea><p class="hint" id="message-note" data-t>${h(w.privateNote)}</p></div>
          <div class="failed" id="failed" role="alert"></div>
          <p class="send"><button class="press" type="submit" id="send"><span data-t>${h(w.send)}</span></button> <button class="link" type="button" id="keep" hidden data-t>${h(w.keep)}</button></p>
        </form>
        <div class="receipt" id="receipt" tabindex="-1" hidden></div>
      </div>
      <p class="sr" role="status" id="reply-status"></p>
    </div>
  </section>

  <section class="closing" id="help">
    <h2 data-t>${h(w.helpTitle)}</h2>
    <ul>${wedding.contacts.map((person) => `<li><strong data-t>${t(person.name)}</strong><span class="phone">${h(person.phone)}</span><p class="links"><a class="link" href="tel:${digits(person.phone)}" data-t data-a="aria-label" aria-label="${h(fill(w.call, { name: say(person.name, lang) }))}">${h(w.callShort)}</a> <a class="link" href="https://wa.me/${digits(person.phone).replace('+', '')}" target="_blank" rel="noopener noreferrer" data-t data-a="aria-label" aria-label="${h(fill(w.whatsapp, { name: say(person.name, lang) }))}">${h(w.whatsappShort)}</a></p></li>`).join('')}</ul>
    <div class="signature"><div class="ring" aria-hidden="true"><b>${h(wedding.monogram)}</b></div>
      <p data-t>${t(wedding.closing)}</p><p class="signed" data-t>${h(names.join(` ${w.weds} `))}</p></div>
    <p class="again needs-script"><button class="link" type="button" id="replay" data-t>${h(w.replay)}</button> <button class="link" type="button" id="motion" aria-pressed="false" data-t>${h(w.motionOff)}</button></p>
  </section>
</main>

<nav class="dock" id="dock" data-a="aria-label" aria-label="${h(w.invite)}"><a href="#events" data-t>${h(w.events)}</a><a href="#directions" data-t>${h(w.directions)}</a><a href="#rsvp" data-t>${h(w.reply)}</a></nav>
<script type="application/json" id="wedding">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export const stars: Theme = {
  colour: '#0a1233',
  first: ['moon', 'milky', 'stars-far', 'stars-near'].map((name) => `/art/${name}.webp`),
  body,
};
