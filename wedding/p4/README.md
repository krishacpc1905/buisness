# Lake palace invitation (p4)

A wedding invitation as one continuous real-time 3D journey through a white marble palace on a lake. Scrolling moves the camera and the clock, from sunrise to fireworks at night, with no cuts and no fades. Phones come first.

The order of the journey and the idea of one big moment and one guest action per chapter follow the public description at [aarav-meera-wedding-showcase](https://github.com/alagappan567/aarav-meera-wedding-showcase). That project keeps its source private, so all code and 3D shapes here are our own.

## Run it

Start P1 first in a separate terminal from p1/backend with npm.cmd install and npm.cmd run dev. For production run npm.cmd run build and npm.cmd start there. Keep it running, then from p4 run the following.

```powershell
npm.cmd install
npm.cmd run dev
```

Opens on http://localhost:5176. The terminal also prints a network address for a phone on the same Wi-Fi.

For the real thing, build it and start the server, which serves the site and forwards replies to P1:

```powershell
npm.cmd run build
npm.cmd start
```

PORT changes the P4 port. P1_API_URL sets the backend origin (default http://127.0.0.1:4000).

## Make it yours

- `src/wedding.ts`: names, date, city, celebrations, venue and story lines. The only file to edit for a new couple.
- In that file, celebrations with the same `block` share one block on the closing card, which is how five celebrations become four blocks. An `address` on a celebration changes where its Location button leads; without one it opens the venue.
- `contacts` in that file: one phone number and email for each family, shown on the invitation card and on the last screen. The ones there now are samples, and the build warns until they are replaced.
- `public/photos/`: the framed photos in the mirror hall. `tools/photos.mjs` makes them from larger originals.
- Add `?to=Sunita` to the link to greet a guest by name and fill in their reply form.

## Replies

P1 stores replies in p1/backend/data/store.json under weddingSlug aarav-meera. Use this slug with P1 admin endpoints. The lakePalace field stores the petal count and latest twelve public wishes. RSVP notes stay private. Persist this file between restarts.

## The start

The first screen asks the guest to choose: take the journey, or see the invitation card (`src/ui/invitation.ts`) with every event, the travel notes and both contacts. The page does not scroll until they choose. From the card they can still reply or take the journey.

## The chapters

| | Chapter | What the guest does |
|---|---|---|
| 1 | Sunrise opening | Choose the journey or the card |
| 2 | Boat ride | Drag to look around |
| 3 | Gate | Tap the marigold curtain |
| 4 | Mehendi | Trace the palms |
| 5 | Sheesh Mahal | Drag the candle, open a photo |
| 6 | Celebrations | Turn the cards |
| 7 | Venue | Drag the model palace |
| 8 | Reply | Hold to tie a thread |
| 9 | Blessings | Tap or hold for petals, write a blessing |
| 10 | Fireworks | Launch one, release a lamp, then open any event's location or call a family from the closing card |

## Where things are

- `src/chapters/`: one file per chapter, with its hour, length, camera points and scene.
- `src/journey/`: scroll position and the single camera path.
- `src/world/`: the palace, sky and light by hour, the lake, and the sharpness control that keeps slow phones smooth.
- `src/kit/`: marble, flowers, fire, petals, hands and other shared parts.
- `src/ui/`: captions, sound and the calls to the server.
- `server/`: the P1 API proxy. Development uses the same code.
- `tools/hand.mjs`: sculpts the hands into `public/models/hand.bin`.

World units are metres. The palace gate is at 0, 0, 0, the water is y = 0 and the lake approach is +z. In development, `p4.go(6.5, 2)` in the browser console jumps to the middle of the seventh chapter, the venue, and plays two seconds.

