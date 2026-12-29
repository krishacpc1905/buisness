# Models "Unit 07", P6's own test exosuit: blender -b --factory-startup -P tools/suit.py -- art/build
# An original rescue suit. It stands in until an authorised character pack is loaded.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

# ---------------------------------------------------------------- skeleton
bone('hips', None, (0, 1.06, 0))
bone('spine', 'hips', (0, 1.17, -.005))
bone('chest', 'spine', (0, 1.32, -.01))
bone('upper', 'chest', (0, 1.47, -.012))
bone('neck', 'upper', (0, 1.68, -.012))
bone('head', 'neck', (0, 1.775, 0))
bone('antenna', 'head', (-.118, 1.93, -.03))
bone('antenna2', 'antenna', (-.124, 2.04, -.04))
pair('clavicle', 'upper', (.055, 1.62, 0))
pair('arm', 'clavicle', (.215, 1.605, -.01))
pair('fore', 'arm', (.325, 1.315, -.014))
pair('hand', 'fore', (.398, 1.05, .008))
pair('thigh', 'hips', (.108, 1.01, 0))
pair('shin', 'thigh', (.125, .555, .012))
pair('foot', 'shin', (.13, .115, -.02))
pair('toe', 'foot', (.136, .045, .115))
pair('podarm', 'upper', (.10, 1.60, -.215))
pair('pod', 'podarm', (.30, 1.70, -.29))
pair('flap', 'upper', (.075, 1.50, -.30))
HAND, DOWN, FWD, SIDE = fingers(BONES['hand.L'][1], (.262, -.955, .03), (0, .0314, 1.))

BONE, CHALK, ORANGE = srgb('#d9d6cc'), srgb('#c4c1b6'), srgb('#e06f22')
GRAPH, RUBBER, DARK, SLATE = srgb('#2d3438'), srgb('#3d4a50'), srgb('#4a4d52'), srgb('#67757a')
GLASS, LIGHT = srgb('#14100a'), srgb('#c9ffe9')

# ---------------------------------------------------------------- body
def calf(u, t):
    back = max(0, -math.cos(rad(t))); front = max(0, math.cos(rad(t)))
    return 1 + .20 * back * math.exp(-((u - .68) / .10) ** 2) + .10 * front * math.exp(-((u - .25) / .16) ** 2)
LEG = Profile([(.100, 1.05, 0, .084, .098, 2.1), (.112, .93, .004, .092, .101, 2.1), (.118, .78, .008, .082, .090, 2.1), (.123, .64, .011, .066, .073, 2.1),
               (.125, .555, .012, .058, .064, 2.1), (.127, .46, 0, .056, .061, 2.1), (.129, .35, -.010, .051, .056, 2.1), (.130, .22, -.018, .042, .046, 2.1), (.130, .10, -.020, .040, .046, 2.1)], shape=calf)
def bicep(u, t): return 1 + .10 * abs(math.cos(rad(t))) * math.exp(-((u - .3) / .12) ** 2) + .08 * math.exp(-((u - .66) / .08) ** 2)
ARM = Profile([(.200, 1.625, -.010, .060, .066, 2.1), (.245, 1.53, -.011, .056, .061, 2.1), (.287, 1.415, -.013, .049, .053, 2.1), (.325, 1.315, -.014, .042, .045, 2.1),
               (.349, 1.23, -.008, .044, .047, 2.1), (.376, 1.13, .001, .037, .039, 2.1), (.400, 1.04, .008, .029, .034, 2.1)], shape=bicep)
def pecs(u, t): return 1 + .05 * math.exp(-((u - .62) / .10) ** 2) * math.exp(-((abs(t if t < 180 else t - 360) - 32) / 26) ** 2)
TRUNK = Profile([(0, .955, 0, .125, .092, 2.3), (0, 1.03, 0, .160, .110, 2.4), (0, 1.10, 0, .158, .108, 2.4), (0, 1.18, -.002, .138, .098, 2.3), (0, 1.26, -.005, .137, .100, 2.3), (0, 1.37, -.010, .156, .114, 2.4),
                 (0, 1.48, -.012, .176, .124, 2.4), (0, 1.57, -.014, .168, .114, 2.3), (0, 1.635, -.014, .118, .088, 2.2), (0, 1.69, -.012, .064, .068, 2.0), (0, 1.80, -.004, .056, .062, 2.0)], shape=pecs)
FOOT = Profile([(.130, .070, -.088, .030, .040, 2.6), (.130, .072, -.065, .046, .058, 2.8), (.131, .078, -.02, .049, .070, 2.8), (.133, .070, .05, .050, .060, 2.8), (.136, .055, .115, .053, .044, 2.8), (.139, .046, .17, .050, .034, 2.7), (.141, .040, .205, .032, .022, 2.4)], front=(0, 1, 0))

legW = along(LEG, ('hips', 'thigh.L', 'shin.L', 'foot.L'), (1.03, .555, .115), (.05, .05, .03))
armW = along(ARM, ('clavicle.L', 'arm.L', 'fore.L', 'hand.L'), (1.61, 1.315, 1.05), (.045, .045, .025))
trunkW = along(TRUNK, ('hips', 'spine', 'chest', 'upper', 'neck', 'head'), (1.14, 1.30, 1.46, 1.68, 1.77), (.05, .06, .06, .03, .025))

kneeU, elbowU, waistU = LEG.u_at(.555), ARM.u_at(1.315), TRUNK.u_at(1.20)
bellows = lambda c, w, k, a: (lambda u: a * math.sin((u - c) * k) * math.exp(-((u - c) / w) ** 4))
tube(LEG, (0, 1), SUIT, legW, RUBBER, nu=54, nt=20, wave=bellows(kneeU, .075, 300, .045), both=True)
tube(ARM, (0, 1), SUIT, armW, RUBBER, nu=48, nt=18, wave=bellows(elbowU, .085, 270, .05), both=True)
tube(TRUNK, (0, 1), SUIT, trunkW, RUBBER, nu=54, nt=32, wave=lambda u: bellows(waistU, .06, 330, .022)(u) + bellows(.90, .05, 330, .05)(u))

# Legs
L = lambda y: LEG.u_at(y)
shell(LEG, (L(.915), L(.672)), (-50, 68), CERAMIC, 'thigh.L', SLATE, off=.021, thick=.012, nu=9, nt=15, bulge=.006, slant=-.10, taper=.10, ridge=.003, both=True)
shell(LEG, (L(.90), L(.70)), (84, 146), CERAMIC, 'thigh.L', BONE, off=.016, thick=.009, nu=6, nt=8, both=True)
shell(LEG, (L(.90), L(.69)), (160, 282), METAL, 'thigh.L', DARK, off=.010, thick=.006, nu=6, nt=12, both=True)
for y in (.875, .715): shell(LEG, (L(y + .011), L(y - .011)), (72, 296), SUIT, 'thigh.L', GRAPH, off=.020, thick=.006, nu=2, nt=24, cut=0, corner=0, both=True, bevel=.0015)
for t, y in ((-52, .90), (62, .90), (-46, .70), (56, .70)):
    p, n = on(LEG, L(y), t, .0215); bolt(p, n, 'thigh.L')
kneeW = lambda p: [('thigh.L', np.full(len(p), .5)), ('shin.L', np.full(len(p), .5))]
shell(LEG, (L(.632), L(.488)), (-66, 66), CERAMIC, kneeW, BONE, off=.026, thick=.013, nu=8, nt=13, bulge=.016, corner=.42, cut=.24, ridge=.004, both=True)
shell(LEG, (L(.600), L(.520)), (-30, 30), METAL, kneeW, DARK, off=.042, thick=.010, nu=5, nt=7, bulge=.006, corner=.4, cut=.25, both=True)
for s in (90, 270):
    p, n = on(LEG, kneeU, s, .008); lathe(p - n * .012, n, [(0, .034), (.016, .034), (.020, .029), (.020, .018), (.015, .016), (.015, 0.001)], METAL, kneeW, STEEL, n=20, both=True, bevel=.0012)
shell(LEG, (L(.462), L(.150)), (-76, 78), CERAMIC, 'shin.L', BONE, off=.022, thick=.012, nu=11, nt=15, bulge=.004, slant=.05, taper=.12, ridge=.007, both=True)
shell(LEG, (L(.395), L(.235)), (-20, 20), METAL, 'shin.L', DARK, off=.0305, thick=.007, nu=5, nt=6, both=True)
shell(LEG, (L(.450), L(.215)), (100, 260), CERAMIC, 'shin.L', SLATE, off=.018, thick=.010, nu=9, nt=16, bulge=.004, taper=.14, both=True)
for i in range(4): shell(LEG, (L(.392 - i * .028), L(.374 - i * .028)), (152, 208), METAL, 'shin.L', DARK, off=.0225, thick=.010, nu=2, nt=7, cut=0, corner=0, bevel=.0012, both=True)
shell(LEG, (L(.170), L(.132)), (0, 360), METAL, 'shin.L', DARK, off=.016, thick=.012, nu=3, nt=30, cut=0, corner=0, both=True)
for t, y in ((-60, .435), (60, .435), (-52, .19), (52, .19)):
    p, n = on(LEG, L(y), t, .0225); bolt(p, n, 'shin.L')

# Boots
footW = lambda p: [('foot.L', 1 - smoothstep(.095, .125, p[:, 2])), ('toe.L', smoothstep(.095, .125, p[:, 2]))]
tube(FOOT, (0, 1), SUIT, footW, GRAPH, nu=26, nt=22, both=True)
Z = lambda z: FOOT.u_at(z, 2)
shell(FOOT, (Z(-.02), Z(.092)), (-84, 84), CERAMIC, 'foot.L', BONE, off=.012, thick=.010, nu=6, nt=15, corner=.2, both=True)
shell(FOOT, (Z(.120), 1.0), (-100, 100), CERAMIC, 'toe.L', BONE, off=.011, thick=.010, nu=6, nt=15, corner=.15, both=True)
shell(FOOT, (0.02, Z(-.035)), (-105, 105), METAL, 'foot.L', DARK, off=.012, thick=.010, nu=5, nt=15, corner=.1, both=True)
for z0, z1, w, b in ((-.105, .100, .118, 'foot.L'), (.106, .222, .118, 'toe.L')):
    n = 5; rows = []
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n; h = w / 2 * (1 - .55 * smoothstep(.15, .235, z)) * (1 - .30 * smoothstep(-.06, -.12, z))
        rows.append((z, h, .134 + .03 * (z + .02)))
    v, f = [], []
    for z, h, x in rows: v += [(x - h, .004, z), (x + h, .004, z), (x + h * .97, .034, z), (x - h * .97, .034, z)]
    for i in range(n):
        a, c = i * 4, i * 4 + 4
        f += [(a, a + 1, c + 1, c), (a + 1, a + 2, c + 2, c + 1), (a + 2, a + 3, c + 3, c + 2), (a + 3, a, c, c + 3)]
    f += [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]
    add(v, [tuple(q) for q in f], METAL, b, GRAPH, bevel=.004, both=True)

# Arms
A = lambda y: ARM.u_at(y)
shell(ARM, (A(1.49), A(1.365)), (12, 172), CERAMIC, 'arm.L', SLATE, off=.016, thick=.010, nu=6, nt=15, bulge=.004, taper=.08, both=True)
shell(ARM, (A(1.475), A(1.375)), (196, 344), METAL, 'arm.L', DARK, off=.008, thick=.006, nu=5, nt=12, both=True)
elbowW = lambda p: [('arm.L', np.full(len(p), .5)), ('fore.L', np.full(len(p), .5))]
shell(ARM, (A(1.352), A(1.272)), (130, 230), CERAMIC, elbowW, BONE, off=.016, thick=.010, nu=6, nt=9, bulge=.010, corner=.4, cut=.22, both=True)
for s in (90, 270):
    p, n = on(ARM, elbowU, s, .004); lathe(p - n * .010, n, [(0, .025), (.013, .025), (.016, .021), (.016, .012), (.012, .011), (.012, .001)], METAL, elbowW, STEEL, n=18, both=True, bevel=.001)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    start = len(PARTS)
    if side == 'L':  # the left forearm carries a shielded tool rail
        shell(ARM, (A(1.262), A(1.085)), (4, 176), CERAMIC, 'fore.L', BONE, off=.018, thick=.011, nu=8, nt=16, bulge=.005, taper=.10)
        shell(ARM, (A(1.250), A(1.095)), (192, 348), CERAMIC, 'fore.L', CHALK, off=.013, thick=.009, nu=7, nt=14)
        shell(ARM, (A(1.235), A(1.110)), (76, 104), METAL, 'fore.L', DARK, off=.030, thick=.014, nu=5, nt=5, corner=.05)
        for i in range(3): shell(ARM, (A(1.222 - i * .036), A(1.200 - i * .036)), (84, 96), GLOW, 'fore.L', LIGHT, off=.0325, thick=.005, nu=2, nt=3, cut=0, corner=0, bevel=.0008, glow=1.)
    else:  # the right forearm carries the arc coil
        shell(ARM, (A(1.268), A(1.215)), (0, 360), CERAMIC, 'fore.L', ORANGE, off=.022, thick=.013, nu=4, nt=30, cut=0, corner=0)
        for i in range(4):
            c, tan = ARM.row(A(1.196 - i * .026)); R = c[3] + .024 - i * .0015; r = .0072
            lathe(c[:3], tan, [(r * math.cos(a), R + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], METAL, 'fore.L', srgb('#b0673a'), n=30, closed=True, bevel=0)
            lathe(c[:3] + tan * .013, tan, [(-.003, R - .013), (.003, R - .013), (.003, R - .005), (-.003, R - .005)], GLOW, 'fore.L', LIGHT, n=26, closed=True, bevel=0, glow=1.)
        for t in (45, 135, 225, 315): shell(ARM, (A(1.215), A(1.092)), (t - 9, t + 9), METAL, 'fore.L', DARK, off=.036, thick=.012, nu=5, nt=3, cut=0, corner=0, bevel=.0015)
        shell(ARM, (A(1.100), A(1.075)), (0, 360), METAL, 'fore.L', STEEL, off=.030, thick=.020, nu=3, nt=30, cut=0, corner=0)
    if side == 'R':
        for part in PARTS[start:]:
            part['v'] = part['v'] * (-1, 1, 1); part['f'] = [tuple(reversed(f)) for f in part['f']]; part['bones'] = 'fore.R'
shell(ARM, (A(1.082), A(1.062)), (0, 360), METAL, 'fore.L', DARK, off=.010, thick=.010, nu=3, nt=24, cut=0, corner=0, both=True)

# Hands
def frame(at): return np.array(at)
def handbox(at, size, mat, color, b, both=True, bevel=.004):
    d, f, s = np.array(size) / 2; v = []
    for a in (-1, 1):
        for q, r in ((-1, -1), (1, -1), (1, 1), (-1, 1)): v.append(np.array(at) + DOWN * d * a + FWD * f * q + SIDE * s * r)
    fs = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    n = np.cross(v[1] - v[0], v[2] - v[0])
    if n.dot(DOWN) > 0: fs = [tuple(reversed(q)) for q in fs]
    add(v, fs, mat, b, color, bevel=bevel, both=both)
PALM = Profile([(*(HAND + DOWN * .004), .024, .030, 2.4), (*(HAND + DOWN * .03), .023, .041, 2.8), (*(HAND + DOWN * .065), .021, .046, 3.0), (*(HAND + DOWN * .092), .016, .044, 3.0)])
tube(PALM, (0, 1), SUIT, 'hand.L', GRAPH, nu=10, nt=20, both=True)
shell(PALM, (.10, .92), (42, 138), CERAMIC, 'hand.L', BONE, off=.008, thick=.008, nu=5, nt=9, corner=.2, both=True)
for name, joints in FINGERS.items():
    r = .0118 if name == 'thumb' else (.0098 if name == 'little' else .0108)
    for k in range(3):
        a, b = joints[k], joints[k + 1]; d = b - a; rk = r * (1 - .09 * k)
        side = SIDE if name != 'thumb' else np.cross(np.cross(d, SIDE), d) / np.dot(d, d)
        F = Profile([(*(a - d * .10), rk * .85, rk * .9, 2), (*(a + d * .15), rk, rk * 1.02, 2.2), (*(a + d * .8), rk * .95, rk * .97, 2.2), (*(b + d * (.16 if k == 2 else .02)), rk * (.55 if k == 2 else .85), rk * (.6 if k == 2 else .88), 2)])
        tube(F, (0, 1), SUIT, f'{name}{k + 1}.L', RUBBER, nu=7, nt=10, both=True)
        shell(F, (.20, .84), (40, 140), METAL if k else CERAMIC, f'{name}{k + 1}.L', DARK if k else CHALK, off=.0036, thick=.0042, nu=3, nt=6, corner=.1, bevel=.0009, both=True, segs=1)

# Trunk
T = lambda y: TRUNK.u_at(y)
shell(TRUNK, (T(1.595), T(1.405)), (9, 84), CERAMIC, 'upper', BONE, off=.026, thick=.014, nu=9, nt=13, bulge=.008, slant=.0, taper=.06, corner=.16, both=True)
shell(TRUNK, (T(1.385), T(1.315)), (12, 78), CERAMIC, 'chest', SLATE, off=.018, thick=.010, nu=5, nt=11, corner=.12, both=True)
shell(TRUNK, (T(1.605), T(1.330)), (-7.5, 7.5), METAL, 'upper', DARK, off=.022, thick=.012, nu=7, nt=4, corner=.1)
shell(TRUNK, (T(1.298), T(1.242)), (-40, 40), CERAMIC, 'chest', SLATE, off=.015, thick=.010, nu=4, nt=13, corner=.14, ridge=.002)
shell(TRUNK, (T(1.228), T(1.175)), (-36, 36), CERAMIC, 'spine', SLATE, off=.015, thick=.010, nu=4, nt=13, corner=.14, ridge=.002)
shell(TRUNK, (T(1.56), T(1.36)), (96, 134), METAL, 'upper', DARK, off=.012, thick=.007, nu=6, nt=6, both=True)
for i in range(3): shell(TRUNK, (T(1.525 - i * .052), T(1.493 - i * .052)), (99, 131), CERAMIC, 'upper', CHALK, off=.020, thick=.008, nu=3, nt=6, both=True)
shell(TRUNK, (T(1.585), T(1.300)), (142, 218), METAL, 'upper', GRAPH, off=.014, thick=.010, nu=7, nt=13)
# Status bars sit off centre on the left breast.
for i in range(5): shell(TRUNK, (T(1.545), T(1.545 - .018 - .006 * (i % 3))), (34 + i * 5.4, 37.4 + i * 5.4), GLOW, 'upper', LIGHT, off=.0355, thick=.005, nu=2, nt=2, cut=0, corner=0, bevel=.0006, segs=1, glow=1.)
for t, y in ((16, 1.575), (74, 1.565), (18, 1.425), (70, 1.425)):
    p, n = on(TRUNK, T(y), t, .0275); bolt(p, n, 'upper')
# Collar
lathe((0, 1.662, -.014), (0, 1, .10), [(-.022, .118), (.014, .128), (.026, .124), (.026, .106), (-.004, .098), (-.022, .100)], METAL, 'upper', DARK, n=44, closed=True)
lathe((0, 1.690, -.011), (0, 1, .10), [(-.006, .119), (.008, .121), (.011, .116), (-.002, .108)], CERAMIC, 'upper', ORANGE, n=44, closed=True, bevel=.0012)
# Belt, pelvis and hip plates
shell(TRUNK, (T(1.115), T(1.062)), (0, 360), METAL, 'hips', DARK, off=.022, thick=.016, nu=4, nt=52, cut=0, corner=0)
shell(TRUNK, (T(1.125), T(1.050)), (-15, 15), METAL, 'hips', STEEL, off=.032, thick=.014, nu=5, nt=7, corner=.2)
shell(TRUNK, (T(1.048), T(.965)), (-34, 34), CERAMIC, 'hips', SLATE, off=.018, thick=.011, nu=5, nt=11, taper=.45, corner=.1)
shell(TRUNK, (T(1.048), T(.975)), (146, 214), CERAMIC, 'hips', CHALK, off=.018, thick=.011, nu=5, nt=11, taper=.3, corner=.1)
hipW = lambda p: [('hips', np.full(len(p), .55)), ('thigh.L', np.full(len(p), .45))]
shell(LEG, (L(1.045), L(.905)), (52, 128), CERAMIC, hipW, BONE, off=.040, thick=.012, nu=6, nt=11, bulge=.004, taper=.2, corner=.2, both=True)
for a, size, c in ((62, (.060, .072, .034), GRAPH), (104, (.066, .080, .038), RUBBER), (146, (.056, .066, .034), GRAPH)):
    for s in (1, -1):
        p, n = on(TRUNK, T(1.088), a * s, .036); box(p, size, SUIT, 'hips', c, rot=(0, a * s, 0), bevel=.008); box(p + n * .006 + np.array((0, size[1] * .32, 0)), (size[0] * 1.04, size[1] * .36, size[2] * .9), SUIT, 'hips', GRAPH, rot=(0, a * s, 0), bevel=.005)
# Shoulders: the left pad is orange with the unit number, the right one is smaller and plain.
padW = lambda s: (lambda p: [(f'clavicle.{s}', np.full(len(p), .55)), (f'arm.{s}', np.full(len(p), .45))])
padL = Ball((.226, 1.590, -.012), (.100, .098, .104), pole=(.62, .78, 0), pw=2.25)
shell(padL, (4, 88), (-118, 118), CERAMIC, padW('L'), ORANGE, off=.006, thick=.013, nu=10, nt=24, corner=.10, cut=.10)
shell(padL, (92, 112), (-104, 104), METAL, padW('L'), DARK, off=.000, thick=.009, nu=3, nt=22, corner=.05)
shell(padL, (34, 76), (52, 98), DECAL, padW('L'), (1, 1, 1), off=.0078, thick=.0012, nu=7, nt=9, cut=0, corner=0, bevel=0)
padR = Ball((-.224, 1.592, -.012), (.092, .092, .098), pole=(-.62, .78, 0), pw=2.25)
shell(padR, (4, 80), (-116, 116), CERAMIC, padW('R'), BONE, off=.006, thick=.013, nu=9, nt=24, corner=.10, cut=.10)
shell(padR, (84, 104), (-100, 100), METAL, padW('R'), DARK, off=.000, thick=.009, nu=3, nt=22, corner=.05)

# Helmet: a round shell with one wide amber window, side lamps and a whip aerial.
SKULL = Ball((0, 1.880, .012), (.116, .146, .136), pw=2.25)
shell(SKULL, (3, 152), (0, 360), CERAMIC, 'head', BONE, off=0, thick=.014, nu=16, nt=40, cut=0, corner=0, bevel=0)
shell(SKULL, (60, 112), (-96, 96), METAL, 'head', DARK, off=.0065, thick=.010, nu=9, nt=34, corner=.16, cut=.16, bulge=.002)
shell(SKULL, (66, 106), (-88, 88), VISOR, 'head', GLASS, off=.0100, thick=.006, nu=9, nt=34, corner=.16, cut=.18, bulge=.007)
shell(SKULL, (8, 54), (-26, 26), CERAMIC, 'head', ORANGE, off=.008, thick=.010, nu=6, nt=9, corner=.12, bulge=.002)
shell(SKULL, (10, 100), (150, 210), CERAMIC, 'head', CHALK, off=.008, thick=.010, nu=9, nt=11, corner=.12)
shell(SKULL, (116, 146), (-60, 60), CERAMIC, 'head', CHALK, off=.010, thick=.010, nu=5, nt=17, corner=.18)
for s in (1, -1):  # breathing filters
    p, n = on(SKULL, 130, 34 * s, .006); lathe(p, n, [(0, .030), (.016, .030), (.022, .026), (.022, .021), (.017, .020), (.017, .001)], METAL, 'head', DARK, n=22, bevel=.0012)
    lathe(p + n * .017, n, [(0, .013), (.004, .013), (.005, .001)], METAL, 'head', STEEL, n=14, bevel=0)
for s in (1, -1):
    lathe((.112 * s, 1.868, .004), (s, 0, 0), [(0, .043), (.018, .043), (.024, .036), (.024, .022), (.018, .020), (.018, .001)], METAL, 'head', STEEL, n=26, bevel=.0014)
    lathe((.112 * s, 1.930, .062), (s * .22, .05, 1), [(-.020, .017), (.018, .021), (.024, .020), (.024, .0165), (.016, .015)], METAL, 'head', DARK, n=18, bevel=.0012)
    lathe((.112 * s, 1.930, .062), (s * .22, .05, 1), [(.012, .0155), (.0185, .0150), (.0205, .001)], GLOW, 'head', LIGHT, n=16, bevel=0, glow=1.)
lathe((-.118, 1.925, -.03), (-.05, 1, -.08), [(-.02, .010), (.012, .010), (.020, .005), (.115, .0032)], METAL, 'antenna', DARK, n=8, bevel=0)
lathe((-.124, 2.038, -.039), (-.05, 1, -.10), [(0, .0030), (.10, .0022), (.102, .0046), (.112, .0046)], METAL, 'antenna2', DARK, n=8, bevel=0)

# Backpack, pod arms, flight pods
box((0, 1.475, -.200), (.270, .300, .130), CERAMIC, 'upper', BONE, taper=(.86, .80), bevel=.018, segs=2)
box((0, 1.470, -.262), (.170, .215, .040), METAL, 'upper', GRAPH, taper=(.9, .9), bevel=.008)
box((0, 1.325, -.185), (.200, .060, .095), METAL, 'upper', DARK, bevel=.010)
for s in (1, -1): lathe((.146 * s, 1.355, -.190), (0, 1, 0), [(-.02, .001), (-.02, .026), (-.008, .034), (.175, .034), (.190, .024), (.190, .012), (.205, .012), (.205, .001)], CERAMIC, 'upper', ORANGE if s > 0 else CHALK, n=22, bevel=.0015)
for i in range(5): box((0, 1.545 - i * .036, -.284), (.120, .016, .012), METAL, 'upper', DARK, bevel=.002)
box((.078, 1.478, -.292), (.050, .150, .010), CERAMIC, 'flap.L', CHALK, bevel=.003, both=True)
def armPod(points, r): pipe(points, r, METAL, 'podarm.L', DARK, n=14, steps=9, both=True)
armPod([(.085, 1.585, -.215), (.150, 1.640, -.245), (.235, 1.690, -.280), (.300, 1.700, -.290)], .021)
lathe((.10, 1.598, -.255), (0, 0, 1), [(0, .034), (.075, .034), (.082, .026), (.082, .001)], METAL, 'podarm.L', STEEL, n=20, both=True, bevel=.0015)
P = np.array((.345, 1.700, -.300))
lathe(P, (0, 1, 0), [(.125, .046), (.140, .062), (.120, .080), (.060, .088), (-.040, .084), (-.110, .066), (-.150, .058), (-.150, .050), (-.105, .056), (-.040, .072), (.060, .072), (.110, .060)], CERAMIC, 'pod.L', BONE, n=40, closed=True, both=True, bevel=0)
lathe(P, (0, 1, 0), [(.100, .066), (.085, .066), (.085, .001), (.100, .001)], METAL, 'pod.L', DARK, n=30, both=True, bevel=0)
lathe(P, (0, 1, 0), [(.140, .001), (.118, .022), (.080, .026), (.080, .001)][::-1], METAL, 'pod.L', STEEL, n=20, both=True, bevel=0)
for i in range(9):
    a = 2 * math.pi * i / 9; box(P + np.array((math.cos(a) * .042, .104, math.sin(a) * .042)), (.044, .004, .020), METAL, 'pod.L', STEEL, rot=(24, -math.degrees(a), 0), bevel=0, both=True, smooth=False)
lathe(P, (0, 1, 0), [(-.098, .054), (-.108, .052), (-.108, .001), (-.098, .001)], GLOW, 'pod.L', LIGHT, n=28, both=True, bevel=0, glow=1.)
lathe(P, (0, 1, 0), [(-.108, .068), (-.108, .074), (-.156, .064), (-.156, .058)], METAL, 'pod.L', STEEL, n=36, closed=True, both=True, bevel=.001)
lathe(P, (0, 1, 0), [(.020, .0855), (.020, .0905), (-.012, .0895), (-.012, .0845)], CERAMIC, 'pod.L', ORANGE, n=40, closed=True, both=True, bevel=.001)
lathe((.300, 1.700, -.292), (1, 0, -.05), [(-.030, .001), (-.030, .032), (-.004, .034), (.004, .028), (.004, .001)], METAL, 'podarm.L', STEEL, n=20, both=True, bevel=.0015)

# Hoses: from the pack to the chest, and down to the belt.
hoseW = lambda p: [('upper', smoothstep(1.16, 1.36, p[:, 1])), ('hips', 1 - smoothstep(1.16, 1.36, p[:, 1]))]
pipe([(.115, 1.34, -.215), (.185, 1.30, -.130), (.186, 1.22, -.060), (.180, 1.13, -.045)], .0125, SUIT, hoseW, GRAPH, ribs=22, steps=66, n=7, both=True)
pipe([(-.060, 1.62, -.200), (-.085, 1.735, -.150), (-.070, 1.775, -.095), (-.050, 1.800, -.088)], .010, SUIT, lambda p: [('upper', 1 - smoothstep(1.68, 1.78, p[:, 1])), ('head', smoothstep(1.68, 1.78, p[:, 1]))], GRAPH, ribs=14, steps=42, n=7)

finish()
