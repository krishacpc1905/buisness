# P8: Written in the Stars

A wedding invitation in midnight navy, silver and pearl, in English and Hindi. An eclipse opens onto the night sky, and guests join the stars to find the date.
It is the second theme of the plan in `invitation-studio.html`. The replies run on the backend of P7, copied without a change (`server/`).

The couple, dates, addresses, phone numbers and photos in it are samples.

## Run it

You need Node 24 or newer.

```powershell
npm install
npm run dev
```

The invitation is at http://localhost:5180/tara-ishaan/, Hindi at `/tara-ishaan/hi/`, and the hosts' page at `/tara-ishaan/host/`.
While working, `?now=2027-12-12T17:00%2B05:30` shows the page as it will be at another time.

The finished version, in one process with its replies:

```powershell
npm run build
npm start
```

It answers at http://localhost:8787. `PORT` changes that. Set `BEHIND_PROXY=1` only behind a proxy that sets the `X-Forwarded-*` headers itself.

## What follows from the date

- The stars form the day of the wedding, whatever day that is, and the page writes the weekday, month and year around it.
- Each day in the schedule shows the moon as it will really be that night (`content/moon.ts`).
- The welcome and the text of the wedding mention an almost full moon. That is true for 12 December 2027. Change those words if you change the date.

## Where the replies are

| | |
|---|---|
| Normally | `data/replies.db`, an SQLite file in this folder. `DATA_DIR` moves it. Back up the whole `data` folder. |
| With `DATABASE_URL` | That Postgres database. The tables are made on the first request. |

P8 keeps its own replies, apart from those of P7. A guest sees "saved" only after the database has confirmed it, and can change their reply from the same browser.

The hosts' page needs a passcode. There is none until you make one. It is shown once, in your own terminal, and only a scrambled copy is kept.

```powershell
npm run passcode -- tara-ishaan
```

## Make it yours

1. Copy `content/weddings/tara-ishaan.ts`, change it, and add it to `content/index.ts`. The first wedding in that list also answers at `/`.
2. Put your photos in a folder and run `npm run photos -- <folder>`. It makes them the right size, keeps their colours, and removes the place and camera details. List them in the record.
3. Replace the sample phone numbers. The build warns while they are still samples, and stops if something is missing or does not fit.

`npm run sky` paints the moon, the stars, the Milky Way and the desert again after a change in `tools/sky.ts`.

## Put it online

**Any server with Node:** `npm run build`, then `npm start`, with a disk that keeps files.

**Vercel, as a demo:** set the project's folder to this one and deploy. Only the pages go online. The form says that it is a demo, and nothing a visitor writes is sent or saved. `DEMO=1` shows the same thing with `npm run dev`.

**Vercel, with replies:** add `DATABASE_URL`, the address of a Postgres database, to the project's settings and deploy again.

Link previews show the project's own address. With your own domain, set `SITE_URL`, such as `https://example.com`.

## Keeping it smooth

A graphics driver stops for a moment the first time something is drawn in a new way. So the page does those things early and unseen:

- `rehearse()` in `src/opening.ts` goes through the whole opening behind the closed cover. A new moving part of the cover belongs in its list.
- The glow, the ink and the words of the date are drawn at an opacity of .002 before they show (`.masked` in `themes/stars/style.css`). At 0 they would not be drawn at all.
- `readyForAnswers()` in `src/motion.ts` does the same for the form.

## Checks

```powershell
npm test
```

This runs the same rules on SQLite and on a small built-in Postgres. `TEST_DATABASE_URL` runs them on a real server; use an empty database, because they write to it.

## Where things are

| Folder | What |
|---|---|
| `content/` | The weddings, the words in both languages, times, the moon and calendar files |
| `server/` | The replies: the backend of P7 |
| `themes/stars/` | The page and its look |
| `src/` | What moves and answers in the browser |
| `tools/` | Makes the pages, the sky, the photos and the share picture |
| `tests/` | The checks |

Type: Kalnia, Alegreya Sans, Gotu and Tiro Devanagari Hindi, all under the SIL Open Font License.
