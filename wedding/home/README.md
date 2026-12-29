# Homepage: live it in

One page that shows every wedding website, and a way to contact you. Plain HTML, CSS and JavaScript, so there is nothing to install or build.

## Look at it

```powershell
node tools/serve.mjs
```

Then open http://localhost:5181.

## The grid

Everything stands on one grid: 12 columns with 72 px at the sides from 900 px wide, 4 columns with 20 px at the sides below that, and always 24 px between columns. The numbers are at the top of `style.css`, with the spacing scale (4, 8, 16, 24, 48, 96). Give a new row the class `cols` and it is on the grid.

The type sizes are there too: `--headline`, `--title`, `--body` and `--label`. Nothing else on the page sets a size. So are the five colors: `--accent` (dark blue, for the main button, hover and focus, and one heart on a screen), `--background`, `--text`, `--soft` and `--rule`. The first screen is dark: there the same names point to their dark versions, set just below the list. The arrow in the "Website you like" box repeats `--text` by hand, because a picture can't read it.

Press G to see the columns. This works only with the command above; the website itself does not have it.

## Put in your contact details

Open `index.html` and search for `YOUR CONTACT DETAILS`. Change the name, and the link and the words of WhatsApp and email. Delete a line you don't want. For Instagram, add a line like the others with `id="instagram"`.

The form uses the same number and address. It writes a message and opens it in WhatsApp or the email app. The page itself sends and keeps nothing. While a detail is still a sample, the page says so, and the form does not open it.

## Change the websites

Each one is an `<article class="site">` in `index.html`, with its picture, name, sentence and link.

| Website | Where it opens |
|---|---|
| The Ram Darbar (p9), Written in the stars (p8), The rain house (p5), The lake palace (p4), Marigold press (p7), Royal velvet (p1) | Their own addresses on Vercel |
| Emerald palace (p2), Blush lotus (p3) | Copies in `sites/`, because they have no address of their own |

After a change in p2 or p3, make its copy again:

```powershell
cd ..\p2\frontend; npx vite build --base=/sites/rhea-kabir/ --outDir ../../home/sites/rhea-kabir --emptyOutDir
```

```powershell
cd ..\p3\frontend; npx vite build --base=/sites/meera-aarav/ --outDir ../../home/sites/meera-aarav --emptyOutDir
```

p6 is not here. It is not a wedding, and its page is unfinished.

## The glass cards

`fan.js` draws the fan on the first screen with Three.js, from the pictures of the websites in `index.html`. It loads after the words and stops drawing when it is off screen. People without WebGL, or who ask for less motion or less data, see `images/fan.webp` instead.

To change the fan, edit `tools/fan.src.js` and run this. It borrows Three.js from `../p5`, so nothing is installed.

```powershell
node tools/build-fan.mjs
```

If the pictures of the websites change, take a new picture of the fan for `images/fan.webp` too.

## Scrolling

The "Scrolling" part of `script.js` moves things to match how far the page is scrolled: the background goes from dark to light, the large heart moves slower than the page and the glass cards faster, and "Eight to try" stays in place for one screen while its cards turn over. If you change `--light`, `--dark` or `--middle`, check that text still reads well halfway: the steps at 36%, 48% and 90% in `place` belong to these colors.

## Buttons, links and cards

All of them react with the same timing and curve, set once near the top of `style.css`: `--pace` (150 ms), `--curve`, `--press` (how small a press makes them) and `--nudge` (how far the arrow moves). The hover colors are next to them: `--over`, `--over-main` and `--tint`.

"Write on WhatsApp", "Write an email" and "Play the clips" also show loading, success or an error in the button. `script.js` does that with `show(button, 'busy')`, `'done'` or `'failed'`. The page can only see that the visitor left for another app or tab, not that a message was sent.

## Where things are

| | |
|---|---|
| `index.html`, `style.css`, `script.js` | The page |
| `fan.js` | The glass cards, made from `tools/fan.src.js` |
| `images/`, `clips/` | A still and a short silent film of each website, 540 by 944 |
| `fonts/` | Hind Vadodara for everything and Shrikhand for the one accent word, both under the SIL Open Font License |
| `sites/` | The copies of p2 and p3 |

The clips play under the mouse, or one at a time on a phone. They stay off for people who ask for less motion or save data, and there is a button to stop them.
