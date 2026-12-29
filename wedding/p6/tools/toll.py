# Toll, the ground fighter. An original P6 character: a bell founder in armour cast like church bells.
# Low and very wide. Bells for forearms, a belfry window for a face, a bell's oak headstock across the back.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *

BRONZE, DEEP, IRON, OAK = srgb('#a8733d'), srgb('#7d5229'), srgb('#4b4a49'), srgb('#6b4a30')
HIDE, SOOT, ROPE, OCHRE, CREAM = srgb('#3d2c22'), srgb('#26211e'), srgb('#a08b66'), srgb('#c2662b'), srgb('#e2d6b8')
LIGHT = srgb('#ffd9a8')
OPT.update(inner=False, weld=True)
H = Human(hip=.99, knee=.525, ankle=.115, hipx=.125, kneex=.160, anklex=.178, shoulder=(.282, 1.545), elbow=(.408, 1.285), wrist=(.482, 1.045), neck=1.610, head=1.685,
          leg=(1.22, 1.28, 1.3), arm=(1.32, 1.36, 1.3), trunk=(1.25, 1.42, 1.28, 1.5), hand=1.22, foot=1.2)
for i, y in enumerate((1.165, .985, .80)): bone(f'sally{i + 1}', 'hips' if i == 0 else f'sally{i}', (-.292 - .012 * i, y, .115))
H.skin(HIDE, boots=SOOT)
H.hands(SOOT, IRON, IRON, mat=METAL)
H.sole(IRON, wide=.132, tall=.040)

# The body is one bell cut into overlapping rings, so it can still bend.
BELL = Profile([(0, 1.632, -.006, .098, .100, 2.1), (0, 1.602, -.006, .170, .146, 2.2), (0, 1.550, -.006, .222, .180, 2.25), (0, 1.460, -.004, .246, .200, 2.25), (0, 1.340, 0, .254, .208, 2.25), (0, 1.220, .002, .264, .216, 2.25), (0, 1.110, .002, .292, .240, 2.2), (0, 1.030, .002, .330, .274, 2.15)])
B = lambda y: BELL.u_at(y)
def ring(P, a, b, bones, color=BRONZE, off=0., thick=.015, nt=60, nu=3, mat=METAL, **k):
    if nu == 2: k.setdefault('bevel', 0)
    shell(P, (a, b), (0, 360), mat, bones, color, off=off, thick=thick, nu=nu, nt=nt, cut=0, corner=0, **k)
ring(BELL, B(1.630), B(1.355), 'upper', nu=11)
ring(BELL, B(1.372), B(1.262), 'chest', off=.006, nu=5)
ring(BELL, B(1.278), B(1.168), 'spine', off=.012, nu=5)
ring(BELL, B(1.184), B(1.030), 'hips', off=.018, thick=.018, nu=6, inner=True)
for y, w, b, off in ((1.566, .010, 'upper', .009), (1.548, .005, 'upper', .007), (1.432, .010, 'upper', .009), (1.366, .016, 'upper', .011), (1.268, .011, 'chest', .016), (1.174, .011, 'spine', .022), (1.090, .007, 'hips', .026), (1.045, .026, 'hips', .031)):
    ring(BELL, B(y + w / 2), B(y - w / 2), b, DEEP if w > .02 else BRONZE, off=off, thick=.014, nu=2)
# A cast band of founder's marks: raised blocks, not letters.
rng = np.random.default_rng(7)
for i in range(34):
    t = i * 360 / 34; y = 1.489; p, n = on(BELL, B(y), t, .002); yaw = math.degrees(math.atan2(n[0], n[2])); kind = i % 5
    for dx, dy, w, h in (((0, 0, .013, .040),) if kind == 0 else ((-.007, 0, .006, .040), (.007, .010, .006, .018)) if kind == 1 else ((0, .012, .020, .008), (0, -.012, .020, .008)) if kind == 2 else ((0, 0, .009, .009),) if kind == 3 else ((0, .006, .020, .007), (0, -.010, .007, .022))):
        a = rad(yaw); box(p + np.array((math.cos(a) * dx, dy, -math.sin(a) * dx)), (w, h, .010), METAL, 'upper', BRONZE, rot=(-8, yaw, 0), bevel=.0016)
# Rope belt with a loose end: the striped woollen grip that ringers pull, called a sally.
for y, off in ((1.200, .034), (1.176, .036)): cord([on(BELL, B(y), t, off)[0] for t in np.linspace(0, 360, 25)[:-1]], .0125, SUIT, 'hips', ROPE, ribs=48, steps=144, n=6, closed=True)
S = lambda i: np.array(BONES[f'sally{i}'][1])
cord([S(1) + (.02, .035, -.02), S(1), lerp(S(1), S(2), .55), S(2)], .0115, SUIT, 'sally1', ROPE, ribs=12, steps=30, n=7)
box(S(1) + (.006, .022, 0), (.050, .050, .044), SUIT, 'sally1', ROPE, rot=(0, 30, 20), bevel=.016, segs=2)
for i in range(7):
    a, b = S(2) + (0, -.008 - .046 * i, 0), 'sally2' if i < 4 else 'sally3'; r0, r1, r2 = ((.016, .029, .034), (.034, .035, .034), (.034, .028, .015))[0 if i == 0 else 2 if i == 6 else 1]
    lathe(a, (0, -1, 0), [(0, r0), (.012, r1 * .97), (.023, r1 * 1.03), (.034, r1 * .98), (.0465, r2)], SUIT, b, OCHRE if i % 2 else CREAM, n=16, bevel=0)
cord([S(3) + (0, -.14, 0), S(3) + (0, -.20, .006), S(3) + (.008, -.27, .012)], .0115, SUIT, 'sally3', ROPE, ribs=8, steps=20, n=7)
lathe(S(3) + (.008, -.262, .012), (0, -1, 0), [(0, .010), (.010, .020), (.026, .020), (.036, .008)], SUIT, 'sally3', ROPE, n=10, bevel=0)

# Legs: iron thighs, domed knees with a clapper ball, greaves that flare like bells over the boots.
shell(H.LEG, (H.al(.22), H.al(.86)), (-72, 96), METAL, 'thigh.L', IRON, off=.014, thick=.012, nu=8, nt=15, bulge=.006, taper=.10, both=True)
shell(H.LEG, (H.al(.36), H.al(.80)), (118, 262), METAL, 'thigh.L', IRON, off=.012, thick=.010, nu=6, nt=11, bulge=.004, taper=.12, both=True)
for k in (.36, .62): shell(H.LEG, (H.al(k - .035), H.al(k + .035)), (0, 360), SUIT, 'thigh.L', SOOT, off=.0275, thick=.010, nu=2, nt=26, cut=0, corner=0, both=True)
shell(H.LEG, (H.al(.02), H.al(.42)), (-62, 78), METAL, H.hipW, BRONZE, off=.050, thick=.014, nu=7, nt=14, corner=.22, cut=.2, tilt=.018, both=True)
shell(H.LEG, (H.al(.375), H.al(.415)), (-50, 66), METAL, H.hipW, DEEP, off=.062, thick=.012, nu=2, nt=13, cut=0, corner=0, both=True)
KNEE = Ball(np.array(H.K) + (0, .004, .018), (.098, .102, .098), pole=(.10, .10, 1), front=(0, 1, 0))
shell(KNEE, (16, 84), (0, 360), METAL, H.kneeW, BRONZE, off=0, thick=.014, nu=7, nt=30, cut=0, corner=0, both=True)
shell(KNEE, (72, 86), (0, 360), METAL, H.kneeW, DEEP, off=.007, thick=.012, nu=2, nt=30, cut=0, corner=0, both=True)
lathe(np.array(H.K) + (.010, .014, .102), (.10, .10, 1), [(0, .046), (.016, .046), (.030, .036), (.040, .018), (.042, .001)], METAL, H.kneeW, DEEP, n=20, both=True, bevel=0)
GREAVE = H.limb(H.leg, [(1.14, .094, .104), (1.32, .098, .112), (1.55, .088, .100), (1.74, .086, .098), (1.88, .100, .114), (1.97, .118, .134)])
g = lambda k: GREAVE.u_at(H.leg(k)[1])
ring(GREAVE, 0, 1, 'shin.L', nu=9, nt=32, both=True, inner=True)
for k, w, c in ((1.20, .030, BRONZE), (1.27, .016, BRONZE), (1.78, .020, BRONZE), (1.94, .058, DEEP)): ring(GREAVE, g(k - w / 2), g(k + w / 2), 'shin.L', c, off=.008, thick=.012, nt=34, nu=2, both=True)
shell(H.FOOT, (H.Z(.055), 1.), (-104, 104), METAL, 'toe.L', IRON, off=.012, thick=.012, nu=7, nt=15, corner=.12, both=True)
shell(H.FOOT, (.02, H.Z(-.03)), (-104, 104), METAL, 'foot.L', IRON, off=.010, thick=.010, nu=5, nt=13, corner=.1, both=True)

# Shoulders: two domed bells, hung from iron bolts.
PAD = Ball((.298, 1.545, -.008), (.142, .132, .142), pole=(.56, .83, 0))
shell(PAD, (4, 93), (0, 360), METAL, H.padW, BRONZE, off=0, thick=.015, nu=11, nt=42, cut=0, corner=0, both=True)
for a, b, c in ((84, 95, DEEP), (66, 69, BRONZE), (34, 37, BRONZE), (28, 30, BRONZE)): shell(PAD, (a, b), (0, 360), METAL, H.padW, c, off=.008, thick=.012, nu=2, nt=42, cut=0, corner=0, both=True)
top = np.array((.298, 1.545, -.008)) + np.array((.56, .83, 0)) / 1.0013 * .134
lathe(top, (.56, .83, 0), [(-.010, .040), (.008, .040), (.014, .034), (.014, .018), (.030, .018), (.034, .012), (.034, .001)], METAL, H.padW, IRON, n=6, both=True, bevel=.002, smooth=False)
shell(H.ARM, (H.aa(.52), H.aa(.86)), (0, 360), METAL, 'arm.L', IRON, off=.012, thick=.010, nu=4, nt=26, cut=0, corner=0, both=True)

# Forearms: a bell on each arm, mouth toward the fist, with a warm ring of light inside.
ARMBELL = H.limb(H.arm, [(1.10, .070, .070), (1.18, .084, .084), (1.40, .089, .089), (1.70, .094, .094), (1.95, .108, .108), (2.14, .130, .130), (2.25, .146, .146)])
a = lambda k: (k - 1.10) / 1.15
ring(ARMBELL, 0, 1, 'fore.L', nu=10, nt=38, both=True, inner=True)
for k, w, c in ((1.21, .035, BRONZE), (1.27, .016, BRONZE), (1.86, .016, BRONZE), (1.92, .035, BRONZE), (2.20, .085, DEEP)): ring(ARMBELL, a(k - w / 2), a(k + w / 2), 'fore.L', c, off=.008, thick=.012, nt=40, nu=2, both=True)
for i in range(12):
    p, n = on(ARMBELL, a(1.56), i * 30, .002); box(p, (.012, .036, .012), METAL, 'fore.L', BRONZE, rot=(0, math.degrees(math.atan2(n[0], n[2])), 14), bevel=.002, both=True)
shell(ARMBELL, (a(2.02), a(2.07)), (0, 360), GLOW, 'fore.L', LIGHT, off=-.019, thick=.006, nu=2, nt=30, cut=0, corner=0, bevel=0, glow=.7, both=True)
lathe(H.arm(1.05), H.arm(1.05) - H.arm(1.5), [(-.030, .070), (0, .070), (.012, .056), (.012, .030)], METAL, 'fore.L', IRON, n=22, both=True, bevel=.002)

# Helmet: a small bell with an arched belfry window. Lamplight shows between the louvres.
HELM = Profile([(0, 1.655, .004, .176, .184, 2), (0, 1.690, .004, .154, .163, 2), (0, 1.750, .005, .137, .149, 2), (0, 1.830, .004, .130, .142, 2), (0, 1.900, .002, .118, .128, 2), (0, 1.950, 0, .088, .094, 2), (0, 1.974, 0, .036, .038, 2)])
h = lambda y: HELM.u_at(y)
low, high, wide = 1.712, 1.872, 43.
def arch(y): return wide * math.sqrt(max(0, 1 - max(0, (y - 1.800) / (high - 1.800)) ** 2))
face = lambda a: (lambda e: (e, 360 - e))(max(.6, arch(high + (low - high) * a)))
ring(HELM, h(1.974), h(high), 'head', nu=8, nt=46, thick=.013)
shell(HELM, (h(high), h(low)), face, METAL, 'head', BRONZE, off=0, thick=.013, nu=13, nt=40, cut=0, corner=0, bevel=0)
ring(HELM, h(low), h(1.655), 'head', nu=4, nt=46, thick=.013, inner=True)
for y, w, c in ((1.668, .024, DEEP), (1.700, .007, BRONZE), (1.912, .008, BRONZE), (1.926, .005, BRONZE)): ring(HELM, h(y + w / 2), h(y - w / 2), 'head', c, off=.008, thick=.012, nt=46, nu=2)
frame = [(y, -arch(y)) for y in np.linspace(low + .002, 1.800, 6)] + [(1.800 + (high - 1.800) * math.sin(q), -wide * math.cos(q)) for q in np.linspace(.18, math.pi - .18, 13)] + [(y, arch(y)) for y in np.linspace(1.800, low + .002, 6)]
cord([on(HELM, h(y), t, .004)[0] for y, t in frame], .0095, METAL, 'head', DEEP, n=8, steps=44)
shell(HELM, (h(low + .009), h(low - .009)), (-wide - 3, wide + 3), METAL, 'head', DEEP, off=.012, thick=.022, nu=3, nt=15, cut=0, corner=0)
for i in range(6):
    y = low + .026 + i * .0245; e = arch(y + .004) - 1.5
    if e > 6: shell(HELM, (h(y + .013), h(y - .013)), (-e, e), METAL, 'head', IRON, off=-.012, thick=.005, nu=2, nt=13, cut=0, corner=0, tilt=.020, bevel=.001)
shell(HELM, (h(high + .01), h(low - .01)), (-52, 52), GLOW, 'head', LIGHT, off=-.044, thick=.004, nu=6, nt=11, cut=0, corner=0, bevel=0, glow=1.0)
lathe((0, 1.962, 0), (0, 1, 0), [(0, .046), (.016, .046), (.022, .038), (.022, .001)], METAL, 'head', DEEP, n=26, bevel=.0015)
hoop((0, 2.004, 0), (1, 0, 0), .030, .0105, METAL, 'head', BRONZE); hoop((0, 2.000, 0), (0, 0, 1), .030, .009, METAL, 'head', BRONZE)

# The headstock: the oak beam a bell swings from, worn as a yoke.
box((0, 1.590, -.252), (.70, .092, .088), SUIT, 'upper', OAK, bevel=.010, segs=2)
box((0, 1.655, -.252), (.40, .044, .080), SUIT, 'upper', OAK, taper=(.72, 1), bevel=.008)
for x in (.10, .245):
    box((x, 1.600, -.252), (.034, .124 if x < .2 else .104, .100), METAL, 'upper', IRON, bevel=.004, both=True)
    for y in (1.565, 1.615): bolt((x, y, -.302), (0, 0, -1), 'upper', r=.0085)
box((.352, 1.590, -.252), (.018, .104, .100), METAL, 'upper', IRON, bevel=.004, both=True)
lathe((.355, 1.590, -.252), (1, 0, 0), [(0, .034), (.012, .034), (.016, .022), (.052, .022), (.056, .017), (.056, .001)], METAL, 'upper', IRON, n=20, both=True, bevel=.0018)
box((.10, 1.545, -.208), (.050, .120, .060), METAL, 'upper', IRON, bevel=.006, both=True)
cord([(-.30, 1.640, -.252), (-.302, 1.600, -.305), (-.300, 1.540, -.262), (-.300, 1.590, -.198), (-.299, 1.632, -.222)], .011, SUIT, 'upper', ROPE, ribs=14, steps=40, n=7)
cord([(-.275, 1.640, -.252), (-.277, 1.600, -.305), (-.275, 1.540, -.262), (-.275, 1.590, -.198), (-.274, 1.632, -.222)], .011, SUIT, 'upper', ROPE, ribs=14, steps=40, n=7)
finish('TOLL')
