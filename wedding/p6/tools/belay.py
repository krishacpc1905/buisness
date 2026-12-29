# Belay, the agile climber. An original P6 character named after the climbing word for holding someone's rope.
# Small and light: hooded anorak, one-piece snow goggles, a coil of rope, two ice hooks that never leave the hands.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *

MOSS, MOSS2, STONE, COAL = srgb('#5f6b38'), srgb('#434d2a'), srgb('#5c5a52'), srgb('#26282a')
CLAY, OCHRE, BONEW, WEB = srgb('#a9573a'), srgb('#d8a03a'), srgb('#d9d2bf'), srgb('#36393a')
GLASS, LIGHT, BOOT = srgb('#14100a'), srgb('#fff0d0'), srgb('#57402e')
OPT.update(inner=False, weld=True)
def creases(u, t, where, deep=.05, wide=.06):
    """Folds that gather around bends and cuffs, and run slantwise like real cloth."""
    a = rad(t); f = 0
    for at, k in where: f += k * math.exp(-((u - at) / wide) ** 2) * (math.sin((u - at) * 150 + 1.6 * math.sin(a + at * 9)) * .6 + math.sin((u - at) * 87 + 2.3 * math.sin(a * 2 + 1)) * .4)
    return 1 + deep * f + .012 * math.sin(u * 40 + 3 * math.sin(a + 1))
H = Human(hip=.965, knee=.515, ankle=.115, hipx=.098, kneex=.114, anklex=.121, shoulder=(.186, 1.452), elbow=(.279, 1.196), wrist=(.342, .962), neck=1.522, head=1.606,
          leg=(1.02, 1.12, 1.08), arm=(.92, .92, .95), trunk=(.93, .92, .90, .95), hand=.98, foot=1.04, limbs=lambda u, t: creases(u, t, ((.48, 1), (.10, .7), (.56, .8)), .055, .05))
H.skin(STONE, legs=STONE, boots=BOOT, ribs=False)
H.hands(COAL, CLAY, None, mat=SUIT)
H.sole(COAL, wide=.112, tall=.036, mat=SUIT)
LEG, al = H.LEG, H.al

# Anorak, with wide sleeves
JACK = Profile([(0, y, z, a, b, 2.2) for y, z, a, b in ((.945, -.002, .172, .136), (1.000, -.002, .176, .140), (1.050, -.002, .160, .130), (1.120, -.003, .152, .126), (1.210, -.006, .160, .130), (1.310, -.010, .176, .138), (1.390, -.012, .183, .136), (1.445, -.013, .170, .120), (1.490, -.013, .124, .096), (1.530, -.012, .082, .080))],
               shape=lambda u, t: creases(u, t, ((.20, 1.1), (.33, .7), (.05, .5), (.62, .35)), .034, .075))
j = lambda y: JACK.u_at(y)
coat = along(JACK, ('hips', 'spine', 'chest', 'upper'), tuple(map(H.Y, (1.15, 1.30, 1.46))), (.05, .06, .06))
tube(JACK, (0, 1), SUIT, coat, MOSS, nu=64, nt=46)
SLEEVE = H.limb(H.arm, [(-.27, .006, .006), (-.245, .030, .032), (-.17, .052, .056), (-.05, .064, .069), (.14, .066, .070), (.50, .056, .059), (.92, .049, .052), (1.20, .052, .054), (1.60, .046, .048), (1.84, .044, .045), (1.93, .034, .036)], 2.05, shape=lambda u, t: creases(u, t, ((.52, 1.2), (.64, .8), (.88, 1.0), (.26, .5)), .085, .060))
tube(SLEEVE, (0, 1), SUIT, H.armW, MOSS, nu=56, nt=22, both=True)
s = lambda k: SLEEVE.u_at(H.arm(k)[1])
shell(SLEEVE, (s(1.80), s(1.90)), (0, 360), SUIT, 'fore.L', CLAY, off=.006, thick=.010, nu=3, nt=22, cut=0, corner=0, both=True)
shell(SLEEVE, (s(.84), s(1.26)), (120, 240), SUIT, H.elbowW, MOSS2, off=.006, thick=.006, nu=6, nt=10, corner=.3, both=True)
shell(JACK, (j(1.505), j(1.350)), (24, 158), SUIT, 'upper', MOSS2, off=.007, thick=.007, nu=8, nt=18, corner=.05, slant=.12, both=True)
shell(JACK, (j(1.505), j(.960)), (7, 12), METAL, coat, STEEL, off=.006, thick=.004, nu=34, nt=2, cut=0, corner=0, bevel=0)
shell(JACK, (j(1.500), j(.955)), (12, 19), SUIT, coat, MOSS2, off=.010, thick=.007, nu=30, nt=3, cut=0, corner=0)
shell(JACK, (j(1.330), j(1.235)), (30, 66), SUIT, 'chest', MOSS2, off=.011, thick=.012, nu=5, nt=8, corner=.08, bulge=.004)
shell(JACK, (j(1.338), j(1.305)), (28, 68), SUIT, 'chest', MOSS, off=.018, thick=.008, nu=3, nt=8, corner=.2)
shell(JACK, (j(.985), j(.946)), (0, 360), SUIT, 'hips', MOSS2, off=.005, thick=.012, nu=3, nt=46, cut=0, corner=0)

# Head: hood, balaclava, one wide pane of mirrored glass.
FACE = Ball((0, 1.712, .010), (.096, .126, .116), pw=2.1)
shell(FACE, (3, 168), (0, 360), SUIT, 'head', COAL, off=0, thick=.006, nu=16, nt=30, cut=0, corner=0, bevel=0)
tube(Profile([(0, 1.500, -.010, .078, .078, 2), (0, 1.545, -.008, .074, .076, 2), (0, 1.590, .002, .078, .084, 2), (0, 1.625, .008, .072, .080, 2)], shape=lambda u, t: 1 + .035 * math.sin(u * 34 + 2 * math.sin(rad(t)))), (0, 1), SUIT, along(None, ('upper', 'neck', 'head'), (1.525, 1.592), (.02, .03)), CLAY, nu=20, nt=26)
shell(FACE, (55, 101), (-76, 76), CERAMIC, 'head', BONEW, off=.017, thick=.018, nu=9, nt=28, corner=.24, cut=.26, bulge=.002)
shell(FACE, (60, 96), (-68, 68), VISOR, 'head', GLASS, off=.0205, thick=.006, nu=9, nt=28, corner=.26, cut=.30, bulge=.007)
shell(FACE, (70, 86), (72, 288), SUIT, 'head', OCHRE, off=.008, thick=.005, nu=2, nt=22, cut=0, corner=0)
for x in (-.020, 0, .020): p, n = on(FACE, 126, x * 620, .001); box(p, (.007, .024, .006), SUIT, 'head', WEB, rot=(24, x * 620, 0), bevel=.001)
HOOD = Ball((0, 1.722, -.016), (.140, .168, .160), pole=(0, 1, .12), pw=2.1)
gap = lambda a: 62 * float(smoothstep(.20, .46, a)) - 12 * float(smoothstep(.70, 1., a))
def fold(u, t): return HOOD(u, t) + np.array((0, 0, 1.)) * .010 * math.exp(-((t - 180) / 190) ** 2) * math.sin(rad(u) * 9 + math.sin(rad(t)) * 2) * math.sin(rad(u))
class Cowl:
    def __call__(s, u, t): return fold(u, t)
    def centre(s, u): return HOOD.c
shell(Cowl(), (2, 146), lambda a: (gap(a), 360 - gap(a)), SUIT, lambda p: [('upper', 1 - smoothstep(1.555, 1.640, p[:, 1])), ('head', smoothstep(1.555, 1.640, p[:, 1]))], MOSS, off=0, thick=.011, nu=22, nt=38, cut=0, corner=0, inner=True)
rim = [(2 + 144 * a, sg * gap(a)) for sg, rng in ((-1, np.linspace(.97, .27, 14)), (1, np.linspace(.27, .97, 14))) for a in rng]
cord([fold(u, t) + (0, 0, .004) for u, t in rim], .0095, SUIT, lambda p: [('upper', 1 - smoothstep(1.555, 1.640, p[:, 1])), ('head', smoothstep(1.555, 1.640, p[:, 1]))], MOSS2, n=8, steps=54)
COLLAR = Ball((0, 1.525, -.018), (.150, .078, .136))
shell(COLLAR, (14, 100), (30, 330), SUIT, 'upper', MOSS, off=0, thick=.012, nu=9, nt=36, corner=.1)
p, n = on(HOOD, 58, -64, .004); lathe(p, n, [(-.004, .024), (.016, .024), (.022, .020), (.022, .016), (.017, .015)], METAL, 'head', WEB, n=20, bevel=.001); lathe(p + n * .015, n, [(0, .0148), (.003, .014), (.005, .001)], GLOW, 'head', LIGHT, n=16, bevel=0, glow=.9)

# Harness: webbing, leg loops, a belay ring and what hangs from it.
def web(P, a, b, bones, off, color=WEB, nt=40, span=(0, 360), **k): shell(P, (a, b), span, SUIT, bones, color, off=off, thick=.008, nu=2, nt=nt, cut=0, corner=0, **k)
web(JACK, j(1.062), j(1.012), 'hips', .012); web(JACK, j(1.046), j(1.028), 'hips', .020, OCHRE)
web(LEG, al(.29), al(.39), 'thigh.L', .010, nt=26, both=True); web(LEG, al(.325), al(.355), 'thigh.L', .017, OCHRE, nt=26, both=True)
box((0, 1.037, .158), (.050, .046, .018), METAL, 'hips', STEEL, bevel=.005)
hoop((0, .996, .170), (1, 0, 0), .026, .0055, METAL, 'hips', CLAY)
for t, c, d in ((58, STEEL, .0), (72, CLAY, .010), (88, STEEL, .004), (104, OCHRE, .0), (-60, STEEL, .006), (-76, STEEL, 0), (-92, CLAY, .008)):
    q, n = on(JACK, j(1.020), t, .024); w = np.cross((0, 1, 0), n); w /= np.linalg.norm(w)
    cord([q + np.array((0, -.040 - d, 0)) + np.array((0, 1., 0)) * math.cos(e) * .040 + w * math.sin(e) * (.017 + .004 * math.cos(e)) for e in np.linspace(0, 2 * math.pi, 13)[:-1]], .0042, METAL, 'hips', c, n=6, steps=22, closed=True)
lathe((.070, .985, -.168), (0, 1, 0), [(-.085, .001), (-.085, .034), (-.070, .044), (.010, .046), (.018, .050), (.030, .050), (.030, .040), (.020, .001)], SUIT, 'hips', OCHRE, n=20, bevel=0)
# Small flat pack, with the coil of rope worn over it from shoulder to hip.
box((0, 1.330, -.172), (.205, .285, .078), SUIT, 'upper', MOSS2, taper=(.88, .72), bevel=.022, segs=2)
box((0, 1.360, -.214), (.130, .120, .026), SUIT, 'upper', MOSS, bevel=.012)
for x in (.062,): shell(JACK, (j(1.515), j(1.210)), (30, 40), SUIT, 'upper', WEB, off=.019, thick=.010, nu=9, nt=3, cut=0, corner=0, both=True)
LOOP = np.array([(.088, 1.512, .040), (.052, 1.440, .124), (-.020, 1.330, .150), (-.098, 1.215, .140), (-.168, 1.128, .074), (-.192, 1.092, -.010), (-.172, 1.120, -.100), (-.100, 1.225, -.205), (0, 1.350, -.248), (.070, 1.455, -.180), (.098, 1.520, -.070)])
for i in range(6): cord(LOOP, .0086, SUIT, coat, CLAY if i == 3 else OCHRE, n=7, steps=76, closed=True, lay=(.0165, i * math.pi / 3, 2))
cord(LOOP, .0100, SUIT, coat, OCHRE, n=6, steps=60, closed=True)
for f in (.0, 1.0): c = LOOP[2 + int(f)]; hoop(c, LOOP[3 + int(f)] - LOOP[2 + int(f)], .0275, .0060, SUIT, 'chest', CLAY, n=16, m=6)

# Legs: knee pads, gaiters over the boots, two front points for hard walls.
shell(LEG, (al(.86), al(1.16)), (-62, 62), CERAMIC, H.kneeW, CLAY, off=.012, thick=.012, nu=8, nt=12, bulge=.012, corner=.35, cut=.24, both=True)
for k in (.94, 1.09): web(LEG, al(k - .02), al(k + .02), H.kneeW, .010, nt=22, both=True)
GAITER = H.limb(H.leg, [(1.40, .069, .076), (1.55, .066, .075), (1.75, .058, .066), (1.90, .062, .074), (2.02, .066, .086)], 2.1, shape=lambda u, t: creases(u, t, ((.75, .8), (.2, .5)), .03, .16))
tube(GAITER, (0, 1), SUIT, 'shin.L', CLAY, nu=22, nt=24, both=True)
for u in (.03, .60, .95): web(GAITER, u, u + .05, 'shin.L', .005, COAL, nt=24, both=True)
shell(H.FOOT, (H.Z(.125), 1.), (-100, 100), SUIT, 'toe.L', COAL, off=.006, thick=.008, nu=6, nt=13, corner=.1, both=True)
box((H.anklex + .006, .024, .150), (.092, .014, .050), METAL, 'toe.L', STEEL, bevel=.002, both=True)
for x in (-.018, .018): lathe((H.anklex + .010 + x, .024, .215), (0, -.18, 1), [(-.05, .0075), (.012, .0075), (.052, .0012)], METAL, 'toe.L', STEEL, n=7, bevel=0); lathe((-(H.anklex + .010 + x), .024, .215), (0, -.18, 1), [(-.05, .0075), (.012, .0075), (.052, .0012)], METAL, 'toe.R', STEEL, n=7, bevel=0)

# Ice hooks: bent shafts, taped grips, drooped picks.
G = H.HAND + H.DOWN * .074 - H.SIDE * .026
at = lambda f, d=0, sd=0: G + H.FWD * f + H.DOWN * d + H.SIDE * sd
cord([at(-.115, .008), at(0), at(.10, -.012), at(.20, -.034), at(.30, -.030), at(.365, -.002)], .0125, METAL, 'hand.L', WEB, n=10, steps=22, both=True)
cord([at(-.085, .006), at(0), at(.075, -.008)], .0155, SUIT, 'hand.L', OCHRE, n=10, steps=26, ribs=13, both=True)
lathe(at(-.112, .008), -H.FWD, [(0, .013), (.014, .012), (.050, .0015)], METAL, 'hand.L', STEEL, n=8, both=True, bevel=0)
box(at(-.092, .024), (.020, .034, .020), CERAMIC, 'hand.L', CLAY, bevel=.005, both=True)
PICK = Profile([(*at(.362, -.050), .010, .016, 2.6), (*at(.366, 0), .011, .021, 2.6), (*at(.372, .060), .0055, .017, 2.6), (*at(.360, .120), .0042, .013, 2.4), (*at(.330, .178), .0014, .0025, 2)], front=tuple(H.FWD))
tube(PICK, (0, 1), METAL, 'hand.L', STEEL, nu=18, nt=10, both=True)
box(at(.362, -.058), (.026, .024, .034), METAL, 'hand.L', STEEL, bevel=.004, both=True)
finish('BELAY', extras=dict(tip=(at(.330, .178) - H.HAND).round(4).tolist()))
