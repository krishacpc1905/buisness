# Fulmar, the armoured flyer. An original P6 character named after a grey seabird that hardly ever beats its wings.
# Tall and narrow. One broken ring stands behind the back and does all the flying; the helmet runs out into a beak.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *

PLUM, PLUM2, PEARL, SHELL = srgb('#5b3468'), srgb('#46284f'), srgb('#ddd5cf'), srgb('#bfb3b4')
INK, GUN, GLASS, LIGHT = srgb('#24212e'), srgb('#5a5864'), srgb('#0c0a12'), srgb('#fff6c4')
OPT.update(inner=False, weld=True)
H = Human(hip=1.12, knee=.59, ankle=.12, hipx=.100, kneex=.112, anklex=.118, shoulder=(.208, 1.655), elbow=(.300, 1.350), wrist=(.362, 1.072), neck=1.735, head=1.835,
          leg=(.94, .92, .94), arm=(.90, .92, .95), trunk=(.94, .86, .98, .92))
pair('podarm', 'upper', (.045, 1.500, -.205)); pair('pod', 'podarm', (.085, 1.500, -.262)); pair('flap', 'hips', (.062, 1.100, -.118))
H.skin(INK)
H.hands(INK, PEARL, GUN)
H.sole(GUN, wide=.108, tall=.028)
T, al, aa, LEG, ARM = H.T, H.al, H.aa, H.LEG, H.ARM

# Trunk: a deep breastbone like a bird's, with smooth plates running back from it.
base, heart = H.TRUNK, T(1.42)
class Keel:
    def __call__(s, u, t):
        d = (t + 180) % 360 - 180; p = base(u, t); k = math.exp(-(d / 17) ** 2) * math.exp(-((u - heart) / .17) ** 2); return p + np.array((0, 0, .062)) * k
    def centre(s, u): return base.centre(u)
KEEL = Keel()
shell(KEEL, (T(1.600), T(1.315)), (4, 88), CERAMIC, 'upper', PLUM, off=.020, thick=.014, nu=11, nt=17, bulge=.007, slant=.10, corner=.20, cut=.16, both=True)
shell(KEEL, (T(1.615), T(1.215)), lambda a: (-11 + 7 * a, 11 - 7 * a), CERAMIC, 'chest', PEARL, off=.030, thick=.014, nu=13, nt=7, corner=.45, cut=.10, ridge=.006)
for i in range(2): shell(KEEL, (T(1.556 - i * .036), T(1.540 - i * .036)), (44 - i * 4, 72 - i * 5), METAL, 'upper', GUN, off=.031, thick=.008, nu=2, nt=7, slant=.9, cut=0, corner=0, both=True)
for i in range(4): shell(KEEL, (T(1.318 - i * .042), T(1.270 - i * .042)), (8 + i, 80 - i * 4), CERAMIC, ('chest', 'chest', 'spine', 'spine')[i], PLUM2, off=.018 - i * .002, thick=.010, nu=3, nt=11, slant=.5, corner=.2, tilt=.006, both=True)
shell(base, (T(1.58), T(1.20)), (92, 150), METAL, 'chest', GUN, off=.010, thick=.007, nu=8, nt=9, both=True)
shell(base, (T(1.59), T(1.27)), (150, 210), CERAMIC, 'upper', PLUM2, off=.018, thick=.012, nu=8, nt=11, taper=.3, corner=.2)
for i in range(5): box((0, H.Y(1.25 - i * .030), -.108 + i * .001), (.052 - i * .003, .020, .024), METAL, ('spine', 'spine', 'hips', 'hips', 'hips')[i], GUN, bevel=.004)
# Collar: a high pearl cup that shields the neck from the wind.
CUP = Ball((0, 1.765, -.020), (.150, .150, .142))
shell(CUP, (64, 118), lambda a: (74 - 34 * a, 286 + 34 * a), CERAMIC, 'upper', PEARL, off=0, thick=.010, nu=8, nt=26, corner=.12, cut=.14, inner=True)
shell(CUP, (64, 69), (80, 280), METAL, 'upper', GUN, off=.005, thick=.016, nu=2, nt=24, cut=0, corner=0)
# Hips
shell(base, (T(1.120), T(1.066)), (0, 360), METAL, 'hips', GUN, off=.014, thick=.012, nu=3, nt=40, cut=0, corner=0)
shell(base, (T(1.105), T(.965)), lambda a: (-24 + 19 * a, 24 - 19 * a), CERAMIC, 'hips', PEARL, off=.022, thick=.012, nu=7, nt=9, corner=.3, ridge=.004)
shell(LEG, (al(-.02), al(.36)), (42, 132), CERAMIC, H.hipW, PLUM, off=.030, thick=.011, nu=8, nt=12, slant=.20, taper=.35, corner=.3, cut=.2, tilt=.010, both=True)

# Shoulders: teardrops that point backward.
PAD = Profile([(.212, 1.690, .085, .004, .004, 2), (.222, 1.683, .066, .046, .038, 2.1), (.228, 1.672, .010, .080, .064, 2.1), (.232, 1.668, -.060, .070, .054, 2.1), (.240, 1.676, -.130, .034, .026, 2), (.246, 1.690, -.190, .004, .004, 2)], front=(0, 1, 0))
shell(PAD, (.005, .995), (-118, 122), CERAMIC, H.padW, PEARL, off=.012, thick=.011, nu=17, nt=16, cut=0, corner=0, both=True)
shell(PAD, (.16, .86), (52, 70), CERAMIC, H.padW, PLUM, off=.0165, thick=.010, nu=12, nt=4, cut=.2, corner=.3, both=True)
# Arms, with a blade behind each elbow
shell(ARM, (aa(.34), aa(.82)), (20, 176), CERAMIC, 'arm.L', PLUM, off=.012, thick=.009, nu=7, nt=13, bulge=.004, taper=.12, slant=.10, both=True)
shell(ARM, (aa(1.13), aa(1.90)), (0, 178), CERAMIC, 'fore.L', PEARL, off=.014, thick=.010, nu=10, nt=14, bulge=.006, slant=.08, taper=.10, both=True)
shell(ARM, (aa(1.16), aa(1.86)), (190, 350), METAL, 'fore.L', GUN, off=.009, thick=.007, nu=7, nt=10, both=True)
for i in range(3): shell(ARM, (aa(1.34 + i * .13), aa(1.40 + i * .13)), (64, 116), GLOW, 'fore.L', LIGHT, off=.021, thick=.004, nu=2, nt=6, cut=0, corner=0, bevel=.0006, glow=.55, both=True)
FIN = Profile([(*(H.arm(1.72) + (.034, 0, -.022)), .004, .010, 2), (*(H.arm(1.40) + (.044, 0, -.042)), .008, .026, 2), (*(H.arm(1.05) + (.046, 0, -.078)), .008, .034, 2), (*(H.arm(.72) + (.040, 0, -.118)), .005, .022, 2), (*(H.arm(.52) + (.034, 0, -.146)), .002, .004, 2)])
tube(FIN, (0, 1), CERAMIC, 'fore.L', PLUM, nu=16, nt=12, both=True)

# Legs: long fairings with a trailing edge, thin at the heel.
shell(LEG, (al(.24), al(.90)), (-58, 104), CERAMIC, 'thigh.L', PLUM, off=.014, thick=.011, nu=9, nt=16, bulge=.005, slant=-.10, taper=.14, both=True)
shell(LEG, (al(.30), al(.84)), (128, 236), METAL, 'thigh.L', GUN, off=.008, thick=.006, nu=6, nt=9, both=True)
shell(LEG, (al(.88), al(1.12)), (-58, 58), CERAMIC, H.kneeW, PEARL, off=.022, thick=.012, nu=8, nt=11, bulge=.014, corner=.55, cut=.32, both=True)
FAIR = H.limb(H.leg, [(1.12, .056, .062), (1.30, .063, .080), (1.55, .058, .080), (1.80, .048, .064), (1.96, .046, .058)], 2.0, shape=lambda u, t: 1 + .42 * max(0, -math.cos(rad(t))) ** 5 * math.sin(math.pi * min(1, u * 1.15)) ** 1.2)
shell(FAIR, (.02, .99), (0, 360), CERAMIC, 'shin.L', PEARL, off=.004, thick=.010, nu=13, nt=30, cut=0, corner=0, both=True)
shell(FAIR, (.10, .90), (138, 222), CERAMIC, 'shin.L', PLUM, off=.009, thick=.009, nu=10, nt=14, corner=.4, cut=.2, both=True)
shell(FAIR, (.16, .70), (-13, 13), CERAMIC, 'shin.L', PLUM, off=.009, thick=.008, nu=8, nt=5, taper=.6, corner=.4, cut=.15, both=True)
shell(H.FOOT, (H.Z(-.025), H.Z(.095)), (-88, 88), CERAMIC, 'foot.L', PEARL, off=.008, thick=.008, nu=6, nt=13, corner=.2, both=True)
shell(H.FOOT, (H.Z(.118), 1.), (-100, 100), CERAMIC, 'toe.L', PLUM, off=.007, thick=.008, nu=6, nt=13, corner=.15, both=True)
shell(H.FOOT, (.02, H.Z(-.035)), (-105, 105), METAL, 'foot.L', GUN, off=.008, thick=.008, nu=4, nt=12, corner=.1, both=True)

# Helmet: a bird's skull drawn in one line from the nape to the tip of the beak. A dark window on each side.
HX = Profile([(0, y + 1.948, z, a, b, 2.1) for z, y, a, b in ((-.300, .040, .004, .006), (-.225, .032, .040, .040), (-.125, .016, .086, .090), (-.015, .000, .104, .116), (.060, -.006, .097, .102), (.115, -.016, .074, .072), (.165, -.030, .044, .044), (.215, -.050, .019, .020), (.255, -.076, .003, .005))], front=(0, 1, 0))
z = lambda v: HX.u_at(v, 2)
FACE = Ball((0, 1.915, .004), (.091, .126, .108), pw=2.1)
shell(FACE, (2, 170), (0, 360), SUIT, 'head', INK, off=0, thick=.006, nu=14, nt=28, cut=0, corner=0, bevel=0)
shell(HX, (0, 1), lambda a: (-88 - 14 * (1 - a), 88 + 14 * (1 - a)), CERAMIC, 'head', PEARL, off=0, thick=.012, nu=32, nt=27, cut=0, corner=0, inner=True)
for sg in (1, -1): shell(HX, (z(-.20), z(.225)), lambda a: tuple(sorted((sg * (80 + 6 * (1 - a)), sg * (90 + 12 * (1 - a))))), METAL, 'head', GUN, off=.0035, thick=.010, nu=22, nt=3, cut=.05, corner=.4)
shell(HX, (z(-.290), z(.120)), lambda a: (-10 - 22 * math.sin(math.pi * min(1, a * .80)), 10 + 22 * math.sin(math.pi * min(1, a * .80))), CERAMIC, 'head', PLUM, off=.007, thick=.009, nu=16, nt=9, corner=.3, cut=.08, ridge=.004)
shell(FACE, (72, 124), (-84, 84), VISOR, 'head', GLASS, off=.006, thick=.006, nu=11, nt=26, cut=0, corner=0, bevel=0)
shell(FACE, (119, 152), lambda a: (-92 + 30 * a, 92 - 30 * a), CERAMIC, 'head', PEARL, off=.013, thick=.012, nu=7, nt=21, corner=.14, cut=.2, ridge=.004)
shell(FACE, (113, 121), (-96, 96), METAL, 'head', GUN, off=.0115, thick=.010, nu=2, nt=24, cut=0, corner=0)
shell(FACE, (84, 142), (94, 266), CERAMIC, 'head', PLUM2, off=.007, thick=.009, nu=7, nt=19, corner=.15)
for sg in (1, -1): p, n = on(HX, z(.150), 0, .004); lathe(p + (.012 * sg, -.004, -.030), (0, -.30, 1), [(0, .003), (.010, .0100), (.044, .0090), (.047, .0076), (.038, .0060)], METAL, 'head', GUN, n=14, bevel=0)
p, n = np.array((.098, 1.905, -.018)), np.array((1., 0, .06))
lathe(p, n, [(-.012, .034), (.006, .034), (.012, .028), (.012, .017), (.008, .016)], METAL, 'head', GUN, n=22, both=True, bevel=.001)
lathe(p + n * .007, n, [(0, .0155), (.003, .0145), (.004, .001)], GLOW, 'head', LIGHT, n=16, both=True, bevel=0, glow=.8)

# The ring wing: two arcs hinged at the back. Shut they make a hoop, open they bank and lift.
C, R = np.array((0, 1.520, -.300)), .600
def arc(d): d = rad(d); return C + np.array((math.cos(d) * R, math.sin(d) * R * 1.02, -.10 * abs(math.sin(d)) ** 2.2))
ANG = np.linspace(80, -82, 15)
RING = Profile([(*arc(d), .0045 + .0125 * math.cos(rad(d * .98)) ** .7, .034 + .052 * math.cos(rad(d + 6)) ** .8 if abs(d) < 78 else .026, 2) for d in ANG], front=(0, 0, 1))
tube(RING, (0, 1), CERAMIC, 'pod.L', PLUM, nu=44, nt=14, both=True)
shell(RING, (.03, .97), (-58, 58), CERAMIC, 'pod.L', PEARL, off=.0035, thick=.004, nu=34, nt=5, cut=.03, corner=.4, bevel=0, both=True)
shell(RING, (.10, .90), (262, 278), GLOW, 'pod.L', LIGHT, off=.0022, thick=.003, nu=34, nt=2, cut=0, corner=0, bevel=0, glow=.75, both=True)
for k in (.25, .5, .75): shell(RING, (k - .006, k + .006), (0, 360), METAL, 'pod.L', GUN, off=.005, thick=.005, nu=2, nt=16, cut=0, corner=0, bevel=0, both=True)
for u in (.018, .982): shell(RING, (u - .016, u + .016), (0, 360), METAL, 'pod.L', GUN, off=.004, thick=.005, nu=3, nt=16, cut=0, corner=0, bevel=0, both=True)
hinge = np.array(BONES['pod.L'][1])
for d, r in ((38, .0085), (4, .011), (-25, .0085)):
    e = arc(d) * (1, 1, 1); m = lerp(hinge, e, .5) + (0, .010, -.020); tube(Profile([(*hinge, r * 1.5, r * 2.6, 2), (*m, r, r * 2.0, 2), (*e, r * .8, r * 2.4, 2)]), (0, 1), METAL, 'pod.L', GUN, nu=9, nt=10, both=True)
# Hub and hinges
box((0, 1.500, -.150), (.150, .220, .100), CERAMIC, 'upper', PLUM2, taper=(.72, .7), bevel=.022, segs=2)
lathe((0, 1.500, -.180), (0, 0, -1), [(0, .062), (.030, .062), (.040, .052), (.040, .030), (.034, .028)], CERAMIC, 'upper', PEARL, n=34, bevel=.002)
lathe((0, 1.500, -.212), (0, 0, -1), [(0, .029), (.003, .027), (.005, .001)], GLOW, 'upper', LIGHT, n=24, bevel=0, glow=.7)
box((.064, 1.500, -.232), (.052, .046, .046), METAL, 'podarm.L', GUN, bevel=.006, both=True)
lathe((.085, 1.440, -.262), (0, 1, 0), [(0, .001), (0, .014), (.006, .019), (.114, .019), (.120, .014), (.120, .001)], METAL, 'podarm.L', STEEL, n=16, both=True, bevel=.0015)
# Lift engines, one low on each arc
P = arc(-25)
lathe(P, (0, 1, 0), [(.118, .004), (.098, .026), (.060, .041), (0, .047), (-.060, .043), (-.104, .034), (-.104, .028), (-.060, .035), (-.050, .001)], CERAMIC, 'pod.L', PEARL, n=30, both=True, bevel=0)
lathe(P, (0, 1, 0), [(.030, .0485), (.030, .0515), (-.004, .0525), (-.004, .0495)], CERAMIC, 'pod.L', PLUM, n=30, closed=True, both=True, bevel=.001)
lathe(P, (0, 1, 0), [(-.054, .034), (-.062, .032), (-.062, .001), (-.054, .001)], GLOW, 'pod.L', LIGHT, n=22, both=True, bevel=0, glow=1.)

# Tail: two long vanes that trail from the small of the back.
TAIL = Profile([(.062, 1.115, -.112, .010, .030, 2), (.080, 1.030, -.150, .009, .060, 2), (.098, .870, -.195, .007, .066, 2), (.112, .700, -.222, .005, .044, 2), (.120, .575, -.232, .002, .006, 2)], front=(.94, 0, .34))
tube(TAIL, (0, 1), CERAMIC, 'flap.L', PLUM, nu=20, nt=12, both=True)
shell(TAIL, (.62, .995), (0, 360), CERAMIC, 'flap.L', PEARL, off=.0022, thick=.003, nu=8, nt=14, cut=0, corner=0, bevel=0, both=True)
finish('FULMAR')
