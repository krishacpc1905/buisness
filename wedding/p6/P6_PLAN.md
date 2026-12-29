# P6 plan: Marvel multiverse experience

**Status:** revision 2, planning only. No code has been written. This replaces the earlier folded-paper plan, which is dropped in full.

**In short:** the target is a realistic, cinematic Marvel experience in real-time 3D. The engine can be built now. The Marvel characters and worlds need written permission from Marvel and approved assets. Without those, the Marvel version cannot go ahead, and nothing will be put in its place unless you approve it.

## 1. Creative direction

- **Look:** realistic, detailed and game-inspired. Physically based metal, skin, cloth and stone, film-style lighting, haze, sparks and depth.
- **Characters:** full human and creature proportions, detailed materials, their own weight and way of moving. No origami, geometric figures, flat posters or renamed heroes.
- **Camera:** scroll moves one continuous camera path. Characters live on their own clock and never depend on it.
- **Colour and light:** each world has its own light source, haze colour and contrast. The interface stays small and neutral so the scene leads.
- **Type:** one wide, sturdy display face and one plain reading face, both openly licensed. No Marvel logos or lettering without permission.
- **Interface:** text sits in the scene or at the frame edge. No card grids.

## 2. Asset feasibility and licensing

This is research, not legal advice. Have a lawyer check before money is spent or anything is released.

### Who can authorise it

Disney's licensing site gives one written contact for Marvel, for both commercial and non-commercial use and for becoming a licensee: **permissions@marvel.com**. It warns that a reply can take several weeks. Disney's permissions page also has separate choices for app or game developers and for Marvel content.

Disney's general terms allow personal, non-commercial use of its products as supplied, and restrict copying and derivative works. They are not permission for this project.

### What is available today

| Source | What it offers | Usable for P6? |
|---|---|---|
| Written licence from Marvel | Permission, and possibly approved reference or models | **Yes. The only route found that covers this project** |
| Sketchfab and similar, marked Creative Commons | Fan-made Marvel models | **No.** The uploader can license their own work, but not Marvel's character |
| CGTrader and TurboSquid, "editorial" models | Paid Marvel fan models | **No.** Editorial terms cover news and education. TurboSquid says it does not license rights in what a model depicts |
| Models taken from games or films | High-quality characters | **No.** Copied without permission |
| Models made by us or by an AI tool | New models of Marvel characters | **No, not without a licence.** Making the file ourselves does not give us the character |
| Official creator tools | Disney offers Star Wars tools inside Fortnite | **Not for this.** No Marvel version or web version was found |

### Does the kind of use change it?

| Use | Position |
|---|---|
| Local development | Fewer people see it, but copying still happens. Not automatically allowed |
| Private demonstration | Showing it to clients or investors is still use, often commercial. Needs permission |
| Public website or repository | Clearly needs permission. Every file a web page loads can be downloaded |

A licence should therefore name all three.

### What needs authorisation

Character likenesses, costumes, emblems, names and logos, named fictional places, story scenes, music, and actors' faces or voices. Actors' likenesses may need separate consent. Spider-Man and some other characters may involve more than one rights holder, so ask Marvel to confirm for each one.

### Options

| Option | What happens | Result |
|---|---|---|
| **A. Ask Marvel (recommended)** | You send a written request. It should cover the character list, web use, territory, duration, budget, private demos and who supplies models | The real Marvel version, if granted |
| **B. Build the engine meanwhile (recommended with A)** | Test it with a realistic, original human test character, clearly labelled as a test | Proves quality and speed. **Not a replacement cast** |
| **C. Realistic original heroes** | Same cinematic quality, own cast | Only if Marvel says no **and** you approve it |
| **D. Stop** | Wait for an answer | No cost, no progress |

Expect a real chance of refusal, no reply, or a fee beyond the budget.

## 3. Character roster

Every entry is **locked** until its permission is recorded.

| Priority | Characters |
|---|---|
| **1. Original Avengers** | Iron Man, Captain America, Thor, Hulk, Black Widow, Hawkeye |
| **2. Primary** | Spider-Man, Loki, Wolverine, Deadpool, Thanos, Doctor Doom |
| **3. Fantastic Four** | Mister Fantastic, Invisible Woman, Human Torch, The Thing |
| **4. Additional** | Doctor Strange, Scarlet Witch, Black Panther, Venom, Magneto, Silver Surfer, Galactus, Ultron, Ghost Rider, Guardians of the Galaxy |

The first licence request should ask for the six Avengers only. A small request is easier to price and approve.

## 4. Character animation matrix

This is the delivery list for whoever supplies the approved characters, and the engine feature each one needs.

**Every primary character needs:** idle with breathing and weight shifts, entrance, locomotion with start and stop, at least three signature actions, two reactions to the visitor, and transitions between all of them. That is about 10 clips each.

| Character | Signature actions required | Engine feature needed | Hardest part |
|---|---|---|---|
| Iron Man | Flight, energy blast, display effects | Flight blending, aimed arms, glowing parts | Moving armour parts |
| Captain America | Shield throw and catch, close combat | Object that leaves and returns to a hand | Exact catch timing |
| Thor | Lightning, hammer spin, thunder | Branching lightning, cape | Cape and hair |
| Hulk | Ground impact, roar, heavy run | Camera weight, debris | Muscle and skin |
| Black Widow | Agile combat sequence | Fast blending, foot placement | Natural fast movement |
| Hawkeye | Draw, aim, release | Two-hand inverse kinematics, trails | Hands and string together |
| Spider-Man | Swing, landing, acrobatics | Rope physics, surface contact | Convincing swing weight |
| Loki | Illusions, teleporting | Character copies, dissolve | Face and cloth |
| Wolverine | Claw reveal, slashes | Attached parts, trails | Contact |
| Deadpool | Unpredictable moves, talks to the visitor | Interface the character can touch | Humour and timing |
| Thanos | Energy gauntlet, distortion | Screen distortion, large scale | Weight |
| Doctor Doom | Magic, electricity, levitation | Hover, cloak | Cloak |
| Mister Fantastic | Stretching | Extending skeleton, shape changes | Clean shape while stretched |
| Invisible Woman | Vanishing, force field | Refraction | Cost on phones |
| Human Torch | Constant flame, flight | Body fire | Layered transparency |
| The Thing | Heavy walk, ground impact | Shared with Hulk | Rock-like surface |

Characters in priority 4 are specified after the first six are approved.

**Real animation rule:** a character passes only if its joints move with the camera and scroll stopped and all effects switched off. Moving, scaling or tilting an image never passes.

## 5. Cinematic environments

| World | Light and mood | Can be built without Marvel? |
|---|---|---|
| New York City | Wet streets, evening sun between towers | **Yes,** as the real city. Not with Marvel buildings |
| Avengers headquarters | Cool interior, hard morning light | No |
| Asgard | Gold light, vast height | No |
| Sanctum and mystical dimensions | Candlelight, then shifting space | No |
| TVA and branching timelines | Warm office light, glowing threads | No |
| Mutant universe | Overcast, green grounds | No |
| Fantastic Four laboratory | Clean white and blue light | No |
| Latveria | Snow, stone, torches | No |
| Cosmic battlefields | One hard star, deep shadow | Space yes, story elements no |
| Collision finale | All worlds' light at once | No |

**Transitions:** each world hands over through movement and light, for example flying into cloud and out over another sky, or passing through a doorway. No fades or loading screens. Only the current and next worlds stay in memory.

## 6. Proof of concept

**Character:** Iron Man. Armour has no visible face, hair or cloth, so it is the best first test of realism. Spider-Man is second choice, because swinging movement and possibly shared rights make him harder.

| Phase | Work | Needs permission? |
|---|---|---|
| **P0** | Send the request. Set up the engine, loader, lighting stage and controls | No |
| **P1** | Prove everything below with the original test character | No |
| **P2** | Load the approved Iron Man file and repeat the same tests | **Yes** |

If you do not want a test character, P1 waits until an approved Iron Man file arrives.

**The scene:** one character in a dark hangar with haze, a hard rim light and a reflective floor.

**It must show**

1. A detailed, rigged model of up to 60,000 triangles.
2. Continuous idle, breathing and head movement with everything else still.
3. One sequence: wake, step, take-off, hover, energy release, landing, back to idle.
4. Controls: three action buttons, follow the pointer, react to a tap, orbit.
5. Scroll moving only the camera, forwards and backwards, while the character continues.
6. The performance targets in section 8.

**You approve or reject it before any other character starts.**

## 7. Technical architecture

**Kept:** the p5 three.js engine, TypeScript, Vite, native scroll journey, camera path, GLB models, `AnimationMixer` blending, inverse kinematics, springs, shaders and particles, quality tiers, staged loading and disposal, Meshopt and KTX2. No GSAP, React Three Fiber or Framer Motion, because the engine already covers their job.

**Added for realism:** image-based lighting, metal, skin and cloth materials, contact shadows, bloom and colour grading on the high tier.

### Configurable characters

```text
E:\buisness\wedding\p6\            public repository
├── src/engine  actors  effects  worlds  ui
├── src/cast/schema.ts             what a character pack must contain
└── public/cast/test/              test character only

E:\p6-private\cast\<character>\    outside every repository
├── character.glb                  model, skeleton and clips
├── pack.json                      clip names, materials, effects, sounds
└── rights.json                    holder, reference, allowed uses, expiry
```

- `P6_CAST_DIR` tells the local server where private packs are.
- The loader checks `rights.json` against the current mode: `local`, `demo` or `public`. A missing, expired or unsuitable record means the character does not load, and the screen says so.
- The public build refuses to include any pack not marked for public use.
- `.gitignore` and a pre-commit check block model files outside `public/cast/test`.
- Private demos sit behind a sign-in, and only if the licence allows demos.
- The engine code holds no Marvel names, artwork or character-specific code. Those live in the packs.

`rights.json` is a safeguard against mistakes. It is a record of permission, not permission itself.

## 8. Performance budgets

| | High | Medium | Low |
|---|---|---|---|
| Device | Dedicated graphics | Recent phone or integrated graphics | Older phone |
| Frame rate | 60 | 30, steady | 30 |
| Resolution scale, up to | 2 | 1.5 | 1.25 |
| Triangles per main character | 60,000 | 30,000 | 12,000 |
| Detailed characters at once | 4 | 2 | 1 |
| Texture size | 2048 | 1024 | 512 |
| Graphics memory | 500 MB | 250 MB | 150 MB |

| Download | Limit |
|---|---|
| Before the first scene plays | 5 MB |
| Each character pack | 6 MB high, 2 MB low |
| Each world | 10 MB |
| Page code, compressed | 300 KB |

These are targets for the proof of concept to confirm. For reference, p5 ran at about 30 frames a second on this laptop's Intel graphics. The laptop also has an RTX 4060, so both will be tested.

**Accessibility:** a steady-view version for reduced motion, no more than three flashes a second, buttons for every gesture, keyboard control, real text for screen readers, and sound off at first.

## 9. Roadmap

| Step | Work | Stops for |
|---|---|---|
| 1 | Send the request to Marvel | You send it. A draft can be written for you |
| 2 | P0: engine, loader, rights check, stage | |
| 3 | P1: test character, all six proofs | **Gate 1: is the quality right?** |
| 4 | P2: approved Iron Man | **Gate 2: needs licence and files, then your approval** |
| 5 | The other five Avengers, plus New York | **Gate 3: phone and laptop review** |
| 6 | Primary characters and their worlds | Licence for each |
| 7 | Fantastic Four, then additional characters | Licence for each |
| 8 | Finale, sound, accessibility | |
| 9 | Full testing, rights review, release | **Gate 4: Marvel's approval, if the licence requires it** |

**Release tests:** all frame rate and memory targets met, three full journeys without rising memory, sizes from 320×640 to 1920×1080, Chrome, Edge, Firefox and iPhone Safari, whole journey by keyboard, and no unlicensed file in the build or the repository's history.

## 10. Limits and blockers

| Blocker | Effect | What to do |
|---|---|---|
| **No Marvel licence** | Steps 4 to 9 cannot start | Option A now. Option C only with your approval |
| **I cannot make the Marvel characters or their scenes** | Models, animation and artwork must come from Marvel or a studio it approves | I build the engine, stage, loader and tests, and connect approved files |
| Game-quality characters are expensive | A studio normally needs a modeller, rigger and animator for each | Start with one, then get a real quote |
| A web page cannot match a console game | Fewer characters and simpler hair, cloth and fire | One hero moment at a time |
| The test character may look less detailed than a studio model | P1 proves movement, light and speed more than final beauty | Judge final looks at Gate 2 |
| Weak phones | Fire, refraction and skin are costly | Simpler effects on the low tier |
| Approved files may forbid web delivery | Web files can be extracted | Settle this in the licence |

## Decisions needed

1. Send a permission request to Marvel (option A)?
2. Build the engine and test it with an original, realistic test character while waiting (option B)?

## Sources

- [Disney Studio Licensing, Marvel contact](https://www.disneystudiolicensing.com/)
- [Disney permissions request page](https://disneypermissions.my.salesforce-sites.com/WelcomeIntakePage)
- [Disney Terms of Use](https://disneytermsofuse.com/)
- [TurboSquid 3D model licence](https://blog.turbosquid.com/turbosquid-3d-model-license/)
- [CGTrader licences](https://help.cgtrader.com/hc/en-us/sections/360004404438-Licenses-and-rights)
- [Star Wars tools for Fortnite](https://www.fortnite.com/news/star-wars-tools-now-live-for-fortnite-developers-create-your-galaxy-today)

Checked 27 December 2026.
