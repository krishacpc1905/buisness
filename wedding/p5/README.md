# The rain house (p5)

A wedding invitation as one continuous real-time 3D journey through a Kerala house in the monsoon. The guest arrives by canoe in the rain, and as they scroll the rain clears, the wet stone dries and the day turns to night, with no cuts and no fades. Phones come first.

## Run it

```powershell
npm.cmd install
npm.cmd run dev
```

Opens on http://localhost:5177. The terminal also prints a network address for a phone on the same Wi-Fi.

For the real thing, build it and start the server, which serves the site and keeps the replies:

```powershell
npm.cmd run build
npm.cmd start
```

`PORT` changes the port. `DATA_DIR` changes where replies are kept (default `data`). Set `SITE_URL` when building, for example to `https://example.com`, so that a shared link shows the picture `public/share.jpg`.

## Make it yours

- `src/wedding.ts`: names, date, city, celebrations, venue, story lines and contacts. The only file to edit for a new couple. The couple, venue and phone numbers there now are samples, and the build warns until the contacts are replaced.
- An `address` on a celebration changes where its Location button leads; without one it opens the venue.
- `public/photos/`: the five framed photos. `tools/photos.mjs` makes them from larger originals.
- Add `?to=Meera` to the link to greet a guest by name and fill in their reply form.

## The design

The card and two of the surfaces were made in Canva, in the design "Arjun & Nila - Kerala monsoon wedding (p5)". Its exports are in `design/`.

- `design/card.png` is the invitation card. `npm.cmd run photos` cuts its drawing out for the card on the site and for the picture of a shared link.
- `design/laterite.png` and `design/teak.png` are the red stone and the oiled wood. `npm.cmd run textures` makes them repeat without a seam, works out how rough and uneven they are, and draws the other nine surfaces: clay tiles, wet earth, lime plaster, red oxide floor, granite, beaten brass, plaited palm, grass and silk. `npm.cmd run textures plaster` makes only that one again.

Every surface has its own roughness and relief, and `src/kit/surface.ts` adds the weather to all of them: rain darkens them and makes them shine, water runs down the walls, puddles form, moss grows near the ground, and everything dries in patches.

## Replies

Guests can reply in two places: on the jetty at the end of the journey, or on the invitation card. Both use the same form (`src/ui/reply-form.ts`) and the same reply, so sending again from either one changes it.

`npm.cmd run -s replies` prints them as a table that Excel opens. They are stored in `data/replies.json`; back it up, and keep it when the server restarts.

## The chapters

| | Chapter | What the guest does |
|---|---|---|
| 1 | Rain on the canal | Choose the journey or the invitation card |
| 2 | The canoe | Tap the water |
| 3 | The gatehouse | Push the doors open |
| 4 | The flower carpet | Lay the next ring |
| 5 | Our story | Open a photo |
| 6 | The celebrations | Spin the umbrellas, one for each event |
| 7 | The venue | Light the lamps |
| 8 | Your reply | Hold to launch a paper boat |
| 9 | Fireflies | Scatter them, then open any event's location or call a family from the closing card |

## Where things are

- `src/chapters/`: one file per chapter, with its hour, length, camera points and scene. `index.ts` also holds the weather along the journey.
- `src/journey/`: scroll position and the single camera path.
- `src/world/`: the house, the land, the water, the rain, the sky and light by hour, and the sharpness control that keeps slow phones smooth.
- `src/kit/`: materials, masonry, umbrella, canoe, flowers, fire and other shared parts.
- `src/ui/`: captions, the invitation card, the closing card, sound and the calls to the server.
- `server/`: the server and its replies API. Development uses the same code.

World units are metres. The gatehouse is at 0, 0, 0, the water is y = 0 and the canal is +z. In development, `p5.go(6.5, 2)` in the browser console jumps to the middle of the seventh chapter, the venue, and plays two seconds.
