import { clock, format, inOrder, longDate, longDay, primaryOf, say, timesOf, venueOf } from '../../content/time.ts';
import type { Text, Wedding, WeddingEvent } from '../../content/types.ts';
import { closes } from '../../content/time.ts';
import { fill, LANGUAGE_NAMES, wordsFor } from '../../content/words.ts';
import type { Place, Theme } from '../theme.ts';

const h = (text: string | number) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const digits = (phone: string) => phone.replace(/[^\d+]/g, '');
const art = (name: string, size: [number, number], more = '') => `<img src="/art/${name}.webp" alt="" width="${size[0]}" height="${size[1]}" decoding="async" draggable="false" ${more}>`;

/**
 * Marigold Press: a cover of two printed cloths that slide past each other, and the paper beneath.
 * Whatever differs between languages carries data-t (its contents) or data-a (the attributes named),
 * in the same order in every language, so that the page can change language without loading again.
 */
function body(wedding: Wedding, { lang, here, others, demo }: Place) {
  const w = wordsFor(lang, demo), zone = wedding.timezone;
  const t = (text: Text) => h(say(text, lang));
  const names = wedding.couple.map((person) => say(person.name, lang));
  const events = inOrder(wedding), main = primaryOf(wedding), mainTimes = timesOf(main, wedding);
  const longest = Math.max(...wedding.couple.flatMap((person) => wedding.languages.map((each) => [...say(person.name, each)].length)));
  const days = [...Map.groupBy(events, (event) => event.start.slice(0, 10)).values()];
  const hours = (event: WeddingEvent) => { const { start, end } = timesOf(event, wedding); return `${clock(start, zone, lang)} ${w.to} ${clock(end, zone, lang)}`; };
  const contact = wedding.contacts;

  const half = (side: 'left' | 'right', colour: string) => `
    <div class="half ${side}" aria-hidden="true">
      <div class="plate leaves"><i class="near"></i><i class="far"></i></div>
      <div class="plate flowers"><i class="near"></i><i class="far"></i>
        <div class="print">${art(`rosette-${colour}`, [250, 500], 'class="rosette" fetchpriority="high"')}<b class="first" data-t>${h(names[0])}</b><b class="second" data-t>${h(names[1])}</b></div>
      </div>
    </div>`;
  const parrot = (side: string) => `<div class="parrot ${side}">${art('parrot-body', [300, 350], 'data-plate="2"')}${art('parrot-lines', [300, 350], 'data-plate="3"')}</div>`;

  const event = (each: WeddingEvent) => {
    const venue = venueOf(each, wedding);
    return `
      <li class="event" id="event-${each.id}">
        <div class="stamp" aria-hidden="true">${art(`stamp-${each.stamp}-fill`, [240, 240], 'loading="lazy" class="fill"')}${art(`stamp-${each.stamp}-line`, [240, 240], 'loading="lazy" class="line"')}</div>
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

<section class="cover needs-script" id="cover" data-a="aria-label" aria-label="${h(w.invite)}" style="--letters:${longest}">
  ${half('left', 'madder')}${half('right', 'saffron')}
  <p class="sr" data-t>${h(`${w.invite}: ${names.join(` ${w.weds} `)}`)}</p>
  <button class="seal" type="button" id="open"><span class="monogram" aria-hidden="true">${h(wedding.monogram)}</span><span data-t>${h(w.open)}</span></button>
  <a class="tag" id="straight" href="#events" data-t>${h(w.details)}</a>
  <button class="tag" type="button" id="skip" hidden data-t>${h(w.skip)}</button>
</section>

<main id="page" style="--letters:${longest}">
  <section class="hero" id="top">
    <div class="toran" aria-hidden="true" data-plate="0"></div>
    <div class="petals" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
    <div class="perch" aria-hidden="true">${art('bough-leaves', [640, 250], 'class="bough" data-plate="1"')}${parrot('one')}${parrot('two')}${art('bough-flowers', [640, 250], 'class="bough" data-plate="4"')}</div>
    <div class="names">
      <p data-t>${h(w.together)}</p>
      <h1 tabindex="-1" data-t><span>${h(names[0])}</span> <small>${h(w.weds)}</small> <span>${h(names[1])}</span></h1>
      <div class="families">${wedding.couple.map((person) => `<p data-t>${t(person.family)}</p>`).join('')}</div>
    </div>
    <p class="welcome" data-t>${t(wedding.welcome)}</p>
  </section>

  <section class="date" id="date">
    <h2 id="date-title" data-t>${h(w.saved)}</h2>
    <div class="dial">
      ${art('seal', [420, 420], 'class="ring"')}
      <p class="when" data-t><span>${h(format(mainTimes.start, zone, lang, { weekday: 'long' }))}</span> <strong>${h(format(mainTimes.start, zone, lang, { day: 'numeric' }))}</strong> <span>${h(format(mainTimes.start, zone, lang, { month: 'long' }))} ${h(format(mainTimes.start, zone, lang, { year: 'numeric' }))}</span></p>
      <canvas class="rub" width="0" height="0" aria-hidden="true"></canvas>
    </div>
    <div class="after-seal">
      <div class="rubbing" hidden><p data-t>${h(w.sealHint)}</p><button class="press" type="button" id="reveal" data-t>${h(w.reveal)}</button></div>
      <div class="known">
        <div class="count needs-script"><p id="count-title"></p><dl role="timer" aria-labelledby="count-title">${(['days', 'hours', 'minutes', 'seconds'] as const).map((unit) => `<div><dd data-unit="${unit}">0</dd><dt data-t>${h(w[unit])}</dt></div>`).join('')}</dl></div>
        <p class="day-line" hidden></p>
        <p><a class="press" id="day-link" href="${here}${main.id}.ics" data-t data-a="href">${h(w.addDate)}</a></p>
      </div>
    </div>
  </section>

  <section class="schedule" id="events">
    <div class="border" aria-hidden="true"></div>
    <h2 data-t>${h(days.length === 3 && events.length === 5 ? w.scheduleTitle : w.scheduleTitleOther)}</h2>
    <p class="note" data-t>${h(fill(w.zone, { city: say(wedding.city, lang) }))} <a href="${here}all.ics">${h(w.addAll)}</a></p>
    ${days.map((list) => `<h3 class="day" data-t>${h(longDay(timesOf(list[0], wedding).start, zone, lang))}</h3><ol class="events">${list.map(event).join('')}</ol>`).join('')}
  </section>

  <section class="venues" id="directions">
    <div class="border" aria-hidden="true"></div>
    <h2 data-t>${h(w.venuesTitle)}</h2>
    <ul>${wedding.venues.map(venue).join('')}</ul>
    <p class="sr" role="status" id="copied"></p>
  </section>

  ${wedding.photos.length ? `<section class="gallery" id="photos">
    <h2 data-t>${h(w.galleryTitle)}</h2>
    <div class="reel" tabindex="0" role="group" data-a="aria-label" aria-label="${h(w.galleryTitle)}">${wedding.photos.map((photo, i) => `
      <figure><img src="/photos/${h(photo.file)}" width="900" height="1190" loading="lazy" decoding="async" draggable="false" data-a="alt" alt="${t(photo.alt)}"><figcaption data-t>${photo.caption ? t(photo.caption) : ''}${photo.credit ? ` <small>${h(photo.credit)}</small>` : ''}<span class="sr"> ${h(fill(w.photoOf, { n: i + 1, all: wedding.photos.length }))}</span></figcaption></figure>`).join('')}
    </div>
    <p class="turn needs-script"><button class="press" type="button" data-turn="-1" data-t>${h(w.previous)}</button> <button class="press" type="button" data-turn="1" data-t>${h(w.next)}</button></p>
  </section>` : ''}

  ${wedding.travel || wedding.gifts ? `<section class="travel" id="travel">
    ${wedding.travel ? `<h2 data-t>${h(w.travelTitle)}</h2>
    ${wedding.travel.arrive ? `<h3 data-t>${h(w.arriving)}</h3><p data-t>${t(wedding.travel.arrive)}</p>` : ''}
    ${wedding.travel.hotels.length ? `<h3 data-t>${h(w.staying)}</h3><dl class="hotels">${wedding.travel.hotels.map((hotel) => `<div><dt data-t>${t(hotel.name)}</dt><dd data-t>${t(hotel.note)}</dd></div>`).join('')}</dl>` : ''}` : ''}
    ${wedding.gifts ? `<h3 data-t>${h(w.giftsTitle)}</h3><p data-t>${t(wedding.gifts)}</p>` : ''}
  </section>` : ''}

  <section class="rsvp" id="rsvp">
    <div class="card" id="reply">
      <h2 data-t>${h(w.replyTitle)}</h2>
      <p id="reply-by" data-t>${h(fill(w.replyBy, { date: longDate(closes(wedding), zone, lang) }))}</p>
      <noscript><p>${h(w.noScript)}</p></noscript>
      <div class="stage needs-script" id="stage">
        <form id="reply-form" tabindex="-1" novalidate data-a="aria-label" aria-label="${h(w.reply)}">
          <div class="field"><label for="guest-name" data-t>${h(w.name)}</label><p class="hint" id="name-hint" data-t>${h(w.nameHint)}</p>
            <input id="guest-name" name="name" autocomplete="name" maxlength="80" required aria-describedby="name-hint name-wrong"><p class="wrong" id="name-wrong" hidden></p></div>
          <fieldset class="field" aria-describedby="attending-wrong"><legend data-t>${h(w.coming)}</legend>
            <div class="choices"><label class="choice"><input type="radio" name="attending" value="yes" required><span data-t>${h(w.yes)}</span></label><label class="choice"><input type="radio" name="attending" value="no"><span data-t>${h(w.no)}</span></label></div><p class="wrong" id="attending-wrong" hidden></p></fieldset>
          <div class="if-yes" id="if-yes" hidden>
            <div class="field"><label for="party" data-t>${h(w.party)}</label>
              <div class="stepper"><button type="button" data-step="-1" data-a="aria-label" aria-label="${h(w.fewer)}">&minus;</button><input id="party" name="party" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="1" aria-describedby="party-wrong"><button type="button" data-step="1" data-a="aria-label" aria-label="${h(w.more)}">+</button></div><p class="wrong" id="party-wrong" hidden></p></div>
            <fieldset class="field" aria-describedby="events-wrong"><legend data-t>${h(w.which)}</legend>
              <div class="picks">${events.map((each) => `<label class="pick"><input type="checkbox" name="events" value="${each.id}"><i aria-hidden="true"></i><span data-t>${t(each.title)}<small>${h(format(timesOf(each, wedding).start, zone, lang, { weekday: 'short', day: 'numeric', month: 'short' }))}, ${h(clock(timesOf(each, wedding).start, zone, lang))}</small></span></label>`).join('')}</div><p class="wrong" id="events-wrong" hidden></p></fieldset>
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
    <ul>${contact.map((person) => `<li><strong data-t>${t(person.name)}</strong><span class="phone">${h(person.phone)}</span><p class="links"><a class="link" href="tel:${digits(person.phone)}" data-t data-a="aria-label" aria-label="${h(fill(w.call, { name: say(person.name, lang) }))}">${h(w.callShort)}</a> <a class="link" href="https://wa.me/${digits(person.phone).replace('+', '')}" target="_blank" rel="noopener noreferrer" data-t data-a="aria-label" aria-label="${h(fill(w.whatsapp, { name: say(person.name, lang) }))}">${h(w.whatsappShort)}</a></p></li>`).join('')}</ul>
    <div class="signature"><div class="pair" aria-hidden="true">${['one', 'two'].map((side) => `<div class="parrot ${side}">${art('parrot-body', [300, 350], 'loading="lazy"')}${art('parrot-lines', [300, 350], 'loading="lazy"')}</div>`).join('')}</div>
      <p data-t>${t(wedding.closing)}</p><p class="signed" data-t>${h(names.join(` ${w.weds} `))}</p></div>
    <p class="again needs-script"><button class="link" type="button" id="replay" data-t>${h(w.replay)}</button> <button class="link" type="button" id="motion" aria-pressed="false" data-t>${h(w.motionOff)}</button></p>
    <div class="border" aria-hidden="true"></div>
  </section>
</main>

<nav class="dock" id="dock" data-a="aria-label" aria-label="${h(w.invite)}"><a href="#events" data-t>${h(w.events)}</a><a href="#directions" data-t>${h(w.directions)}</a><a href="#rsvp" data-t>${h(w.reply)}</a></nav>
<script type="application/json" id="wedding">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export const marigold: Theme = {
  colour: '#ad3a1e',
  first: ['saffron', 'madder', 'cover-flower-madder', 'cover-leaves-madder', 'cover-flower-saffron', 'cover-leaves-saffron', 'rosette-madder', 'rosette-saffron'].map((name) => `/art/${name}.webp`),
  body,
};
