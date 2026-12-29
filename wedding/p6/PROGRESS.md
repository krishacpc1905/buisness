# P6 progress

27 December 2026. **The hangar and three original heroes are built and tested. They wait for visual approval.** No Marvel character is in it yet.

Run it with `npm run dev`, then open http://localhost:5178. The names at the top change the hero. `?cast=toll`, `fulmar` or `belay` opens one directly, `?cast=test-suit` opens Unit 07 and `?cast=test-dummy` the second test rig. `?quality=low`, `medium` or `high` fixes the quality.

## The three heroes

All three are own designs, not Marvel characters, and say so on the page. They are stand-ins: a licensed pack takes the place of any of them without a change to the engine.

| Hero | Who | Own moves | Own effects |
|---|---|---|---|
| Toll, ground fighter | Bronze bell armour with green patina, a lamp behind louvres, a striped bell rope | Three blows, Ring the bells | Cracked floor that glows and fades, rings of sound, sparks, dust |
| Fulmar, armoured flyer | Pearl and plum, seabird helmet, a ring-shaped wing with two lift engines | Fly, Barrel roll, Gust | Engine flames, wing streaks, a hoop of pushed air |
| Belay, climber | Hooded green jacket, goggles, rope coil, two ice hooks | Climb, Somersault, Hook spin | Hook streaks, sparks where a hook bites, a head lamp |

Belay climbs the stacked containers, steps over the edge, stands on top and somersaults down. Tapping the floor from up there does the same and then walks on.

## Done

| Part | State |
|---|---|
| Hangar | Steel hall, open door with moving sky, wet concrete that mirrors the hall, shadows, light shafts, haze, dust, film grading |
| Characters | Three heroes (52 to 58 joints, 11 to 14 clips each) and Unit 07 for tests. Models come from `tools/*.py`, moves from `tools/styles.mjs`; `node tools/model.mjs toll` rebuilds one |
| Hero switcher | Three names at the top. The hero on stage keeps going until the next has loaded, and a lost file leaves them there with a message |
| Movement | Idle, walk, run, jump and flinch in each hero's own manner, plus the moves above |
| On top of the clips | Feet stay on the ground and step over ramps, head follows the camera, arm aims, antenna springs, cloth, breathing |
| Effects | The ones above, plus landing dust, and Unit 07's electric arc and ground pulse |
| Control | Scroll moves the camera, drag orbits, tap the floor to walk there, tap the character, buttons and number keys |
| Replaceable characters | A character is a folder with `pack.json`. The engine has no character-specific code |
| Clips on other skeletons | Tested with a second rig that has other joint names, another rest pose and another scale |
| Licensed files | Served only on this computer, from `E:\p6-private\cast` (create it, or name another folder in `P6_CAST_DIR`). The build stops if one is left in `public/cast` |

## Acceptance checks

| # | Check | Result |
|---|---|---|
| 1 | Moves its own joints | Yes, a skinned skeleton |
| 2 | Moves when scrolling stops | Yes. Hand 32 mm, head 20 mm, chest 7 mm within two seconds of idle |
| 3 | Orbit in real time | Yes, tested with a real drag |
| 4 | Several actions | Five or six buttons for each hero, plus tapping the floor and the hero |
| 5 | Smooth changes | No joint jumps in 73 to 115 seconds of mixed actions per character. No foot sinks more than 1 cm, except for a tenth of a second when Fulmar (2 cm) or Belay (4 cm) jumps while running over a ramp |
| 6 | Looks cinematic | For you to judge |
| 7 | No console errors | None at 1600×900, 1280×720, 812×375, 375×812 and 320×640, or with reduced motion |
| 8 | Hooks hold the wall | A set hook stays where it bit, to within a centimetre, while the body climbs past it |
| 9 | Switching is clean | About half a second. Graphics memory is the same after nine switches |
| 10 | Speed measured | Below |

## Speed

Hidden Chrome on this laptop, 1920×1080 window, waiting for the graphics chip to finish every frame (`node tools/measure.mjs intel` or `rtx`).

| Chip | Hero | Usual frame | Slow frames | Drawn at |
|---|---|---|---|---|
| RTX 4060 Laptop | Toll | 3.6 to 5.2 ms, 8.4 in the last scene | up to 11 ms | Full size, high quality |
| RTX 4060 Laptop, computer busy | Fulmar and Belay | 10.6 to 12.8 ms | up to 16 ms | Full size, high quality |
| RTX 4060 Laptop, computer busy | Unit 07, to compare | 11 to 13.4 ms | up to 15 ms | Full size, high quality |
| Intel UHD | All three | 20 to 34 ms, about 29 to 49 a second | up to 48 ms | 75% size, low quality after the first seconds |

Other programs were using the graphics chip during the later runs, and one of those runs read 16 to 22 ms. In the same conditions Fulmar and Belay run as fast as Unit 07, which read 3.7 to 4.2 ms when the computer was quiet. **Fulmar and Belay still need a reading on a quiet computer.** Intel now drops to low quality, which it did not do with Unit 07 before. That may be the busy computer or the new effects.

Script 210 KB compressed. Whole build 17 MB with all five characters. One visit loads one hero: 2.5 to 3 MB on a computer and 1.1 to 1.6 MB on a phone, and about the same again for each change of hero. First load took 8 to 21 s in these tests, from this computer, against 6 to 7 s before.

## Not finished or not known

- Toll has 70,218 triangles, over the plan's 60,000. Belay has 60,552 and Fulmar 56,884. Phone models have 21,470, 15,866 and 15,562.
- Belay's hooks swing through nearby objects other than the containers: only that wall is measured.
- The names Toll, Fulmar and Belay had one quick web search, not a trademark check.
- Not tested on a real phone, or in Safari, Firefox or Edge.
- Feet slide a little while planted: 4 to 6 cm a second walking, 16 to 20 running.
- Clips are made by hand, not captured from a person. Licensed characters would need better ones.
- Loading picks a full or a light model. It does not stream better detail in later, and only one character is on stage at a time.
- There is no sound.
- Morph targets drive only breathing and bracing. There is no face.

## Marvel assets

| Question | Finding |
|---|---|
| Availability | No authorised Marvel model for a web project was found. The route is a written licence from Marvel, permissions@marvel.com. A reply can take several weeks |
| Quality and rig | Unknown until Marvel names what it would supply. Fan and shop models vary, and their sellers cannot license the character |
| Animation | Any humanoid rig in GLB should take the clips through `retarget` and the `bones` list in its pack. Capes, webs, hammers and shields need their own clips and effects |
| What to ask for | GLB or FBX, humanoid skeleton, under 60,000 triangles, 2K textures, and rights that name local development, private demonstrations and a public website |
| Restrictions | Every file a web page loads can be downloaded. The licence must allow that before anything goes online |

Sources and the full comparison are in section 2 of `P6_PLAN.md`.

## Next, after approval

1. Send the permission request for the first six Avengers.
2. Improve what the visual review asks for.
3. Add the first licensed character when its files arrive.
