# P9: Ram Darbar, a wedding invitation in Ayodhya

A walk through a 3D mandir on the Saryu. The lamps write "The Aggrawal Family invites you", the sun comes up, and **Go** starts a guided darshan: Shri Ganesh, then Shri Ram with Sita, Laxman and Hanuman. After it comes the invitation, on top of a stack of cards: one for each celebration and a last one with the venue. A tap on a card makes it pop away and shows the next. Then come the countdown, the photographs and the reply.

The setting is Ayodhya. The wedding is in Adajan, Surat, and every date, map and address says so.

## Run it

You need Node 24 or newer.

```powershell
npm install
npm run dev
```

It opens at http://localhost:5182. A phone on the same Wi-Fi can open it at this computer's address with the same port.
A link ending in `?to=Meera%20Shah` greets that guest and fills in their name.

The finished version, in one process with its replies:

```powershell
npm run build
npm start
```

## Make it yours

Everything a guest reads is in `src/wedding.ts`. These are still samples, and the build warns until they are replaced:

- the couple's names, the date, and the phone numbers
- the venue's name and address, and **`venue.mapUrl`**, the Google Maps link. While it is empty, the button and the map show Adajan, Surat. The small map on the page searches for the venue's name and address, so write those as Google Maps knows them.
- the celebrations: names, times and places. Each has a card in the stack, in the order of the list. Its `look` picks the colour and the drawing: `haldi`, `mehendi`, `sangeet`, `pheras` or `reception`. The drawings are in `src/ui/prints.ts` and the colours in `src/style.css`, under `.leaf`.

For other photographs, put them in the `photos` folder next to this one and run `npm run photos`. Then change the titles in `src/wedding.ts`.

For a link preview with a picture, build with the site's address: `$env:SITE_URL='https://example.com'; npm run build`.

## Replies

They are saved in `data/replies.json` in this folder. `DATA_DIR` moves it. Back that file up. `npm run --silent replies > replies.csv` makes a table for a spreadsheet.

The hosting must keep files on a disk, so real replies need a server such as `npm start` on Render or a VPS.

## On Vercel, as a demo

It is online at https://ram-darbar-wedding.vercel.app, from the branch `p9-ram-darbar`. Vercel keeps no files, so there the form says that it is a demo, and nothing a visitor writes is sent or saved. The lamps light all the same. `$env:DEMO='1'; npm run dev` shows it on this computer.

## How it is built

| | |
|---|---|
| `src/chapters/` | One file for each part of the journey: its camera path, its stops and its words. `index.ts` has the order and the hour of the day. |
| `src/world/` | The mandir, the ghat, the river, the sky and the two shrines. |
| `src/kit/` | Stone, fire, garlands, petals and the carving tools. |
| `src/journey/` | The camera path, and the scroll that the guide moves. |
| `tools/murtis.mjs` | Sculpts the murtis: `npm run murtis`, or one of them with `npm run murtis -- ram`. All take about a minute and a half. |
| `tools/textures.mjs` | Draws the stone, the carving and the faces. |

The mandir is modelled from published facts about the Shri Ram Janmabhoomi Mandir: three storeys, five mandapas, 161 feet, 32 steps from the east. It is an artist's version and not a survey. Nothing was taken from the Sketchfab model that was given as a reference, because its page forbids use as input to AI programs and it cannot be downloaded.

## Keeping it smooth

- `src/world/sharpness.ts` lowers the resolution a little when frames come late, and raises it again when they do not.
- Bare stone uses a material without gloss (`matte` in `src/kit/stone.ts`). Most of the screen is stone, so this matters more than the number of triangles.
- Everything is sent to the graphics card during the opening, so that nothing stutters when it is first seen.
- Guests who ask their device for less motion get the same journey in steps, without the camera flights.
