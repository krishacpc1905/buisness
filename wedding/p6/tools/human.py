# A clothed body with adjustable proportions. The reference is the test suit's body; each hero stretches and thickens it.
from kit import *

def lerp(a, b, k): return np.array(a, float) * (1 - k) + np.array(b, float) * k
def calf(u, t):
    back = max(0, -math.cos(rad(t))); front = max(0, math.cos(rad(t)))
    return 1 + .20 * back * math.exp(-((u - .68) / .10) ** 2) + .10 * front * math.exp(-((u - .25) / .16) ** 2)
def bicep(u, t): return 1 + .10 * abs(math.cos(rad(t))) * math.exp(-((u - .3) / .12) ** 2) + .08 * math.exp(-((u - .66) / .08) ** 2)
def pecs(u, t): return 1 + .05 * math.exp(-((u - .62) / .10) ** 2) * math.exp(-((abs(t if t < 180 else t - 360) - 32) / 26) ** 2)
def half(a, b): return lambda p: [(a, np.full(len(p), .55)), (b, np.full(len(p), .45))]
def bellows(c, w, k, a): return lambda u: a * math.sin((u - c) * k) * math.exp(-((u - c) / w) ** 4)

class Human:
    def __init__(s, hip, knee, ankle, hipx, kneex, anklex, shoulder, elbow, wrist, neck, head, leg=(1, 1, 1), arm=(1, 1, 1), trunk=(1, 1, 1, 1), hand=1., foot=1., limbs=None):
        s.hip, s.knee, s.ankle, s.anklex, s.head, s.size, s.foot = hip, knee, ankle, anklex, head, hand, foot
        s.Y = lambda y: float(np.interp(y, (.955, 1.06, 1.605, 1.68, 1.775, 1.88), (hip - .105, hip, shoulder[1], neck, head, head + .105)))
        bone('hips', None, (0, hip, 0))
        for n, p, y, z in (('spine', 'hips', 1.17, -.005), ('chest', 'spine', 1.32, -.01), ('upper', 'chest', 1.47, -.012)): bone(n, p, (0, s.Y(y), z))
        bone('neck', 'upper', (0, neck, -.012)); bone('head', 'neck', (0, head, 0))
        s.S, s.E, s.W = (*shoulder, -.01), (*elbow, -.014), (*wrist, .008)
        s.H, s.K, s.A = (hipx, hip - .05, 0), (kneex, knee, .012), (anklex, ankle, -.02)
        pair('clavicle', 'upper', (.055, shoulder[1] + .015, 0)); pair('arm', 'clavicle', s.S); pair('fore', 'arm', s.E); pair('hand', 'fore', s.W)
        pair('thigh', 'hips', s.H); pair('shin', 'thigh', s.K); pair('foot', 'shin', s.A); pair('toe', 'foot', (anklex + .006, .045, -.02 + .135 * foot))
        s.HAND, s.DOWN, s.FWD, s.SIDE = fingers(s.W, np.array(s.W) - s.E + (0, 0, -.014), (0, .0314, 1.), hand)
        ly = lambda y: float(np.interp(y, (.10, .115, .555, 1.01, 1.05), (ankle - .015, ankle, knee, hip - .05, hip - .01)))
        lx = lambda y: float(np.interp(y, (.115, .555, 1.01), (anklex, kneex, hipx))); lf = lambda y: float(np.interp(y, (.115, .555, 1.01), leg[::-1]))
        fold = limbs or (lambda u, t: 1)
        s.LEG = Profile([(lx(y), ly(y), z, a * lf(y), b * lf(y), 2.1) for y, z, a, b in ((1.05, 0, .084, .098), (.93, .004, .092, .101), (.78, .008, .082, .090), (.64, .011, .066, .073), (.555, .012, .058, .064), (.46, 0, .056, .061), (.35, -.010, .051, .056), (.22, -.018, .042, .046), (.10, -.020, .040, .046))], shape=lambda u, t: calf(u, t) * fold(u, t))
        af = lambda k: float(np.interp(k, (0, 1, 2), arm))
        s.ARM = Profile([(*s.arm(k), a * af(k), b * af(k), 2.1) for k, a, b in ((-.07, .060, .066), (.26, .056, .061), (.655, .049, .053), (1, .042, .045), (1.32, .044, .047), (1.70, .037, .039), (2.04, .029, .034))], shape=bicep)
        tf = lambda y: float(np.interp(y, (1.03, 1.22, 1.48, 1.66), trunk))
        s.TRUNK = Profile([(0, s.Y(y), z, a * tf(y), b * tf(y), p) for y, z, a, b, p in ((.955, 0, .125, .092, 2.3), (1.03, 0, .160, .110, 2.4), (1.10, 0, .158, .108, 2.4), (1.18, -.002, .138, .098, 2.3), (1.26, -.005, .137, .100, 2.3), (1.37, -.010, .156, .114, 2.4),
                          (1.48, -.012, .176, .124, 2.4), (1.57, -.014, .168, .114, 2.3), (1.635, -.014, .118, .088, 2.2), (1.69, -.012, .064, .068, 2.0), (1.80, -.004, .056, .062, 2.0))], shape=pecs)
        s.FOOT = Profile([(anklex + x, y * (.6 + .4 * foot), -.02 + (z + .02) * foot, a * foot, b * foot, p) for x, y, z, a, b, p in ((0, .070, -.088, .030, .040, 2.6), (0, .072, -.065, .046, .058, 2.8), (.001, .078, -.02, .049, .070, 2.8), (.003, .070, .05, .050, .060, 2.8), (.006, .055, .115, .053, .044, 2.8), (.009, .046, .17, .050, .034, 2.7), (.011, .040, .205, .032, .022, 2.4))], front=(0, 1, 0))
        s.legW = along(s.LEG, ('hips', 'thigh.L', 'shin.L', 'foot.L'), (hip - .03, knee, ankle), (.05, .05, .03))
        s.armW = along(s.ARM, ('clavicle.L', 'arm.L', 'fore.L', 'hand.L'), (shoulder[1] + .005, elbow[1], wrist[1]), (.045, .045, .025))
        s.trunkW = along(s.TRUNK, ('hips', 'spine', 'chest', 'upper', 'neck', 'head'), tuple(map(s.Y, (1.14, 1.30, 1.46, 1.68, 1.77))), (.05, .06, .06, .03, .025))
        s.kneeW, s.elbowW, s.hipW, s.padW = half('thigh.L', 'shin.L'), half('arm.L', 'fore.L'), half('hips', 'thigh.L'), half('clavicle.L', 'arm.L')
    # Places along a limb: 0 at its root, 1 at the middle joint, 2 at its end, more to go past it.
    def arm(s, k): return lerp(s.S, s.E, k) if k < 1 else lerp(s.E, s.W, k - 1)
    def leg(s, k): return lerp(s.H, s.K, k) if k < 1 else lerp(s.K, s.A, k - 1)
    def al(s, k): return s.LEG.u_at(s.leg(k)[1])
    def aa(s, k): return s.ARM.u_at(s.arm(k)[1])
    def T(s, y): return s.TRUNK.u_at(s.Y(y))
    def Z(s, z): return s.FOOT.u_at(-.02 + (z + .02) * s.foot, 2)
    def limb(s, which, rows, pw=2., shape=None):
        """A new surface around a limb: (place, half width, half depth)."""
        return Profile([(*which(k), a, b, pw) for k, a, b in rows], shape=shape)

    def skin(s, color, legs=None, boots=None, ribs=True):
        k = 1 if ribs else 0
        tube(s.LEG, (0, 1), SUIT, s.legW, legs or color, nu=48, nt=18, wave=bellows(s.al(1), .075, 300, .045 * k), both=True)
        tube(s.ARM, (0, 1), SUIT, s.armW, color, nu=42, nt=16, wave=bellows(s.aa(1), .085, 270, .05 * k), both=True)
        tube(s.TRUNK, (0, 1), SUIT, s.trunkW, color, nu=40, nt=28, wave=bellows(s.T(1.20), .06, 330, .022 * k))
        at = -.02 + .125 * s.foot
        footW = lambda p: [('foot.L', 1 - smoothstep(at - .01, at + .02, p[:, 2])), ('toe.L', smoothstep(at - .01, at + .02, p[:, 2]))]
        tube(s.FOOT, (0, 1), SUIT, footW, boots or legs or color, nu=24, nt=20, both=True)
    def sole(s, color, wide=.118, tall=.034, mat=METAL):
        for z0, z1, b in ((-.105, .100, 'foot.L'), (.106, .222, 'toe.L')):
            v, f, n = [], [], 5
            for i in range(n + 1):
                z = z0 + (z1 - z0) * i / n; h = wide * s.foot / 2 * (1 - .55 * float(smoothstep(.15, .235, z))) * (1 - .30 * float(smoothstep(-.06, -.12, z))); x = s.anklex + .004 + .03 * (z + .02); z = -.02 + (z + .02) * s.foot
                v += [(x - h, .004, z), (x + h, .004, z), (x + h * .97, tall, z), (x - h * .97, tall, z)]
            for i in range(n):
                a, c = i * 4, i * 4 + 4; f += [(a, a + 1, c + 1, c), (a + 1, a + 2, c + 2, c + 1), (a + 2, a + 3, c + 3, c + 2), (a + 3, a, c, c + 3)]
            add(v, f + [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)], mat, b, color, bevel=.004, both=True)
    def hands(s, glove, plate=None, tips=None, mat=CERAMIC):
        z, at = s.size, lambda d: s.HAND + s.DOWN * d * s.size
        palm = Profile([(*at(.004), .024 * z, .030 * z, 2.4), (*at(.03), .023 * z, .041 * z, 2.8), (*at(.065), .021 * z, .046 * z, 3.0), (*at(.092), .016 * z, .044 * z, 3.0)])
        tube(palm, (0, 1), SUIT, 'hand.L', glove, nu=10, nt=18, both=True)
        if plate: shell(palm, (.10, .92), (42, 138), mat, 'hand.L', plate, off=.008, thick=.008, nu=5, nt=9, corner=.2, both=True)
        for name, joints in FINGERS.items():
            r = (.0118 if name == 'thumb' else (.0098 if name == 'little' else .0108)) * z
            for k in range(3):
                a, b = joints[k], joints[k + 1]; d = b - a; rk = r * (1 - .09 * k)
                F = Profile([(*(a - d * .10), rk * .85, rk * .9, 2), (*(a + d * .15), rk, rk * 1.02, 2.2), (*(a + d * .8), rk * .95, rk * .97, 2.2), (*(b + d * (.16 if k == 2 else .02)), rk * (.55 if k == 2 else .85), rk * (.6 if k == 2 else .88), 2)])
                tube(F, (0, 1), SUIT, f'{name}{k + 1}.L', glove, nu=7, nt=9, both=True)
                if tips: shell(F, (.20, .84), (40, 140), METAL, f'{name}{k + 1}.L', tips, off=.0036, thick=.0042, nu=3, nt=5, corner=.1, bevel=.0009, both=True)

def hoop(c, axis, R, r, mat, bones, color, n=28, m=8, **k):
    """A closed ring of round bar."""
    lathe(c, axis, [(r * math.cos(a), R + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, m + 1)[:-1]], mat, bones, color, n=n, closed=True, bevel=0, **k)
