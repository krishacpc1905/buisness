# Shared tools for building characters: skeleton, plates, tubes, turned parts, and the baking at the end.
# Space: metres, Y up, facing +Z, so the character's left side is +X. Every bone rests without rotation.
import json, math, os, sys
import bmesh, bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT, PHONE, RAYS = sys.argv[sys.argv.index('--') + 1], '--light' in sys.argv, 8 if '--draft' in sys.argv else 28  # the light model is for phones
os.makedirs(OUT, exist_ok=True)
rad = math.radians

# ---------------------------------------------------------------- skeleton
BONES = {}
def bone(name, parent, at):
    BONES[name] = (parent, np.array(at, float))
def pair(name, parent, at):
    for s, side in ((1, 'L'), (-1, 'R')):
        bone(f'{name}.{side}', parent if parent in BONES else f'{parent}.{side}', (at[0] * s, at[1], at[2]))

FINGERS = {}
def fingers(hand, down, forward, size=1.):
    """Three joints for each finger. Returns the directions along the hand, toward the thumb and out of its back."""
    HAND = np.array(hand, float); DOWN = np.array(down, float); DOWN /= np.linalg.norm(DOWN)
    FWD = np.array(forward, float); FWD -= DOWN * FWD.dot(DOWN); FWD /= np.linalg.norm(FWD)
    SIDE = np.cross(DOWN, FWD)  # out of the back of the left hand is +X-ish
    if SIDE[0] < 0: SIDE = -SIDE
    for i, (name, z, drop, lens) in enumerate((('index', .034, .088, (.036, .027, .023)), ('middle', .011, .093, (.040, .029, .024)),
                                                ('ring', -.012, .089, (.037, .027, .023)), ('little', -.034, .080, (.030, .022, .020)))):
        at = HAND + (DOWN * drop + FWD * z) * size
        joints = [at]
        for l in lens: joints.append(joints[-1] + DOWN * l * size)
        FINGERS[name] = joints
    at = HAND + (DOWN * .030 + FWD * .040 - SIDE * .010) * size
    direction = DOWN * .72 + FWD * .62 - SIDE * .30; direction /= np.linalg.norm(direction)
    FINGERS['thumb'] = [at, at + direction * .036 * size, at + direction * .066 * size, at + direction * .091 * size]
    for name, joints in FINGERS.items():
        for k in range(3): pair(f'{name}{k + 1}', 'hand' if k == 0 else f'{name}{k}', joints[k])
    return HAND, DOWN, FWD, SIDE

# ---------------------------------------------------------------- parts
SUIT, CERAMIC, METAL, VISOR, GLOW, DECAL = range(6)
PARTS = []
OPT = dict(inner=True, weld=False)  # inner: also build the unseen backs of plates; weld: join the ends of closed rings
def srgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))
STEEL = srgb('#8d9094')

def add(verts, faces, mat, bones, color, bevel=.0028, segs=1, angle=32, both=False, uv=None, glow=0., smooth=True):
    verts = np.asarray(verts, float); bevel = 0 if PHONE else bevel
    PARTS.append(dict(v=verts, f=faces, mat=mat, bones=bones, color=color, bevel=bevel, segs=segs, angle=angle, uv=uv, glow=glow, smooth=smooth))
    if both:
        m = verts * (-1, 1, 1)
        if callable(bones): other = lambda p, b=bones: [(swap(n), w) for n, w in b(p * (-1, 1, 1))]
        else: other = swap(bones)
        PARTS.append(dict(v=m, f=[tuple(reversed(f)) for f in faces], mat=mat, bones=other, color=color, bevel=bevel, segs=segs, angle=angle, uv=uv, glow=glow, smooth=smooth))
def swap(n): return n[:-1] + ('R' if n.endswith('.L') else 'L') if n[-2:] in ('.L', '.R') else n

def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Profile:
    """A limb or trunk: cross-sections along a path. `u` runs 0..1 along it, `t` is degrees: 0 front, 90 toward +X."""
    def __init__(self, rows, front=(0, 0, 1), shape=None):
        r = np.array(rows, float); d = np.linalg.norm(np.diff(r[:, :3], axis=0), axis=1)
        self.at = np.concatenate([[0], np.cumsum(d)]) / d.sum(); self.r = r
        m = np.zeros_like(r); m[1:-1] = (r[2:] - r[:-2]) / (self.at[2:] - self.at[:-2])[:, None]
        m[0] = (r[1] - r[0]) / (self.at[1] - self.at[0]); m[-1] = (r[-1] - r[-2]) / (self.at[-1] - self.at[-2])
        self.m = m; self.front = np.array(front, float); self.shape = shape
    def row(self, u):
        u = min(1, max(0, u)); i = min(len(self.at) - 2, max(0, int(np.searchsorted(self.at, u, 'right') - 1)))
        h = self.at[i + 1] - self.at[i]; s = (u - self.at[i]) / h; a, b, c, e = self.r[i], self.m[i], self.r[i + 1], self.m[i + 1]
        p = (2 * s**3 - 3 * s**2 + 1) * a + (s**3 - 2 * s**2 + s) * h * b + (3 * s**2 - 2 * s**3) * c + (s**3 - s**2) * h * e
        d = ((6 * s**2 - 6 * s) * a + (3 * s**2 - 4 * s + 1) * h * b + (6 * s - 6 * s**2) * c + (3 * s**2 - 2 * s) * h * e) / h
        return p, d[:3] / np.linalg.norm(d[:3])
    def __call__(self, u, t):
        p, tan = self.row(u); b = self.front - tan * self.front.dot(tan); b /= np.linalg.norm(b)
        a = np.cross(b, tan); a = a if a[0] >= 0 else -a
        s, c = math.sin(rad(t)), math.cos(rad(t)); k = 2 / p[5]; f = self.shape(u, t) if self.shape else 1
        return p[:3] + a * p[3] * f * math.copysign(abs(s) ** k, s) + b * p[4] * f * math.copysign(abs(c) ** k, c)
    def centre(self, u): return self.row(u)[0][:3]
    def u_at(self, y, axis=1):  # where along the path a height is reached
        us = np.linspace(0, 1, 201); ys = np.array([self.centre(u)[axis] for u in us]); return us[np.argmin(abs(ys - y))]

class Ball:
    """Part of an ellipsoid. `u` is degrees from its pole, `t` is degrees around it."""
    def __init__(self, c, r, pole=(0, 1, 0), front=(0, 0, 1), pw=2.):
        self.c = np.array(c, float); self.r = np.array(r, float); self.pw = pw
        self.y = np.array(pole, float); self.y /= np.linalg.norm(self.y)
        z = np.array(front, float); z -= self.y * z.dot(self.y); self.z = z / np.linalg.norm(z)
        self.x = np.cross(self.y, self.z)
    def __call__(self, u, t):
        k = 2 / self.pw; q = lambda v: math.copysign(abs(v) ** k, v)
        s = math.sin(rad(u))
        return self.c + self.x * self.r[0] * q(s) * q(math.sin(rad(t))) + self.y * self.r[1] * q(math.cos(rad(u))) + self.z * self.r[2] * q(s) * q(math.cos(rad(t)))
    def centre(self, u): return self.c

def normal(S, u, t, du, dt):
    a = S(u + du, t) - S(u - du, t); b = S(u, t + dt) - S(u, t - dt); n = np.cross(a, b); l = np.linalg.norm(n)
    out = S(u, t) - S.centre(u)
    if l < 1e-12: return out / (np.linalg.norm(out) + 1e-12)
    n /= l
    return n if n.dot(out) >= 0 else -n

def ends(n, cut):  # rows across a plate, with extra ones where its corners are cut
    if cut <= 0: return np.linspace(0, 1, n)
    return np.concatenate([[0], np.linspace(cut, 1 - cut, max(2, n - 2)), [1]])

def shell(S, u, t, mat, bones, color, off=.010, thick=.010, nu=6, nt=10, cut=.12, corner=.14, bulge=0., slant=0., taper=0., ridge=0., tilt=0., both=False, inner=None, **k):
    """A curved plate lying on a surface: thickness, cut corners, rounded rim. `t` may be a function of the way down the plate; `tilt` leans it outward at the bottom."""
    back = OPT['inner'] if inner is None else inner
    span = t if callable(t) else (lambda a: t); t = span(.5)
    if PHONE: nu, nt = (max(4, round(nu * .55)) if cut > 0 else max(2, round(nu * .55))), max(2, round(nt * .55))
    step = (u[1] - u[0]) * .01; A = ends(nu, cut); B = np.linspace(0, 1, nt); outer, inner, uv = [], [], []
    for a in A:
        near = max(0, 1 - min(a, 1 - a) / cut) if cut > 0 else 0; t = span(a)
        for b in B:
            m = 2 * b - 1; w = (1 - corner * near) * (1 - taper * a)
            uu = u[0] + (u[1] - u[0]) * a + slant * (u[1] - u[0]) * abs(m); tt = (t[0] + t[1]) / 2 + (t[1] - t[0]) / 2 * m * w
            p = S(uu, tt); n = normal(S, uu, tt, step, .5)
            lift = off + bulge * (1 - (2 * a - 1) ** 2) * (1 - m * m) + ridge * max(0, 1 - abs(m) * 5) + tilt * (a - .5)
            outer.append(p + n * lift); inner.append(p + n * (lift - thick)); uv.append((b, 1 - a))
    na, nb = len(A), nt; N = na * nb; faces = []; t = span(0)
    q = lambda i, j: i * nb + j
    p00, p01, p10 = outer[0], outer[1], outer[nb]; n0 = normal(S, u[0] + step, (t[0] + t[1]) / 2 - (t[1] - t[0]) * .4, step, .5)
    flip = np.cross(p10 - p00, p01 - p00).dot(n0) < 0
    F = lambda *f: faces.append(tuple(reversed(f)) if flip else f)
    for i in range(na - 1):
        for j in range(nb - 1):
            F(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1))
            if back: F(N + q(i, j), N + q(i, j + 1), N + q(i + 1, j + 1), N + q(i + 1, j))
        if not OPT['weld'] or min(span(A[k])[1] - span(A[k])[0] for k in (i, i + 1)) < 359: F(q(i, 0), N + q(i, 0), N + q(i + 1, 0), q(i + 1, 0)); F(q(i, nb - 1), q(i + 1, nb - 1), N + q(i + 1, nb - 1), N + q(i, nb - 1))
    for j in range(nb - 1):
        F(q(0, j), q(0, j + 1), N + q(0, j + 1), N + q(0, j)); F(q(na - 1, j), N + q(na - 1, j), N + q(na - 1, j + 1), q(na - 1, j + 1))
    add(outer + inner, faces, mat, bones, color, both=both, uv=(uv + uv) if mat == DECAL else None, **k)

def tube(S, u, mat, bones, color, nu=30, nt=24, wave=None, cap=True, both=False, **k):
    """A closed skin around a profile, used for the undersuit."""
    if PHONE: nu, nt, wave = max(4, round(nu * .4)), max(6, round(nt * .55)), None
    v, f = [], []; us = np.linspace(u[0], u[1], nu)
    for x in us:
        c = S.centre(x)
        for j in range(nt):
            p = S(x, 360 * j / nt); v.append(c + (p - c) * (1 + (wave(x) if wave else 0)))
    flip = np.cross(np.array(v[nt]) - v[0], np.array(v[1]) - v[0]).dot(np.array(v[0]) - S.centre(us[0])) < 0
    F = lambda *q: f.append(tuple(reversed(q)) if flip else q)
    for i in range(nu - 1):
        for j in range(nt):
            n = (j + 1) % nt; F(i * nt + j, (i + 1) * nt + j, (i + 1) * nt + n, i * nt + n)
    if cap: F(*range(nt)); F(*[(nu - 1) * nt + j for j in reversed(range(nt))])
    add(v, f, mat, bones, color, bevel=0, both=both, **k)

def basis(axis, up=(0, 1, 0)):
    y = np.array(axis, float); y /= np.linalg.norm(y); up = np.array(up, float)
    if abs(y.dot(up)) > .95: up = np.array((0, 0, 1.))
    z = up - y * up.dot(y); z /= np.linalg.norm(z); return np.cross(y, z), y, z

def lathe(at, axis, rows, mat, bones, color, n=24, both=False, closed=False, **k):
    """Turned part: rows of (distance along the axis, radius)."""
    if PHONE: n = max(6, round(n * .45))
    x, y, z = basis(axis); at = np.array(at, float); v, f = [], []
    for d, r in rows:
        for j in range(n):
            a = 2 * math.pi * j / n; v.append(at + y * d + (x * math.cos(a) + z * math.sin(a)) * r)
    m = len(rows)
    for i in range(m if closed else m - 1):
        for j in range(n):
            q = (j + 1) % n; i2 = (i + 1) % m; f.append((i * n + j, i * n + q, i2 * n + q, i2 * n + j))
    if not closed: f.append(tuple(reversed(range(n)))); f.append(tuple((m - 1) * n + j for j in range(n)))
    # Outward faces follow the direction of the rows.
    area = sum((rows[i][0] * rows[(i + 1) % m][1] - rows[(i + 1) % m][0] * rows[i][1]) for i in range(m)) if closed else (rows[0][0] - rows[-1][0])
    if area > 0: f = [tuple(reversed(q)) for q in f]
    add(v, f, mat, bones, color, both=both, **k)

def box(at, size, mat, bones, color, rot=(0, 0, 0), taper=(1, 1), bevel=.005, both=False, **k):
    """A block. `taper` scales its top in x and z."""
    x, y, z = np.array(size, float) / 2; tx, tz = taper
    v = np.array([(-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z), (-x * tx, y, -z * tz), (x * tx, y, -z * tz), (x * tx, y, z * tz), (-x * tx, y, z * tz)])
    a, b, c = map(rad, rot)
    R = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]) @ np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]) @ np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    add(v @ R.T + np.array(at), [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], mat, bones, color, bevel=bevel, both=both, **k)

def pipe(points, r, mat, bones, color, n=10, steps=22, ribs=0, both=False, **k):
    P = Profile([(*p, r, r, 2) for p in points], front=(.3, .2, .93))
    tube(P, (0, 1), mat, bones, color, nu=steps, nt=n, wave=(lambda u: .12 * math.sin(u * ribs * 2 * math.pi)) if ribs else None, both=both, **k)

def path(points, steps, closed=False):
    """A smooth line through points, with a frame that never flips."""
    P = np.array(points, float); m = len(P); k = m if closed else m - 1
    get = (lambda i: P[i % m]) if closed else (lambda i: P[i] if 0 <= i < m else 2 * P[max(0, min(m - 1, i))] - P[2 * max(0, min(m - 1, i)) - i])
    C, count = [], steps if closed else steps + 1
    for s in range(count):
        u = s / steps * k; i = min(int(u), k - 1); f = u - i; a, b, c, d = get(i - 1), get(i), get(i + 1), get(i + 2)
        C.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - 3 * c + d - a) * f**3))
    C = np.array(C); T = (np.roll(C, -1, 0) - np.roll(C, 1, 0)) if closed else np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    n = np.cross(T[0], (.31, .52, .79)); N = []
    for t in T: n = n - t * n.dot(t); n = n / np.linalg.norm(n); N.append(n)
    N = np.array(N); B = np.cross(T, N)
    if closed:  # spread the leftover twist, so the ends meet
        e = N[-1] - T[0] * N[-1].dot(T[0]); a = math.atan2(e.dot(B[0]), e.dot(N[0]))
        w = -a * np.arange(count) / count; c, s = np.cos(w)[:, None], np.sin(w)[:, None]; N, B = N * c + B * s, B * c - N * s
    return C, N, B

def cord(points, r, mat, bones, color, n=8, steps=30, closed=False, ribs=0, lay=None, both=False, **k):
    """Round bar or rope along a line. `lay` = (distance, phase, turns) winds it around that line as one strand of several."""
    if PHONE: n, steps, ribs = max(4, round(n * .6)), max(4, round(steps * .45)), 0
    C, N, B = path(points, steps, closed); m = len(C); u = np.arange(m) / (steps or 1); v, f = [], []
    if lay: a = lay[1] + 2 * math.pi * lay[2] * u; C = C + (N * np.cos(a)[:, None] + B * np.sin(a)[:, None]) * lay[0]
    for i in range(m):
        R = (r(u[i]) if callable(r) else r) * (1 + .12 * math.sin(u[i] * ribs * 2 * math.pi) if ribs else 1)
        for j in range(n): a = 2 * math.pi * j / n; v.append(C[i] + (N[i] * math.cos(a) + B[i] * math.sin(a)) * R)
    for i in range(m if closed else m - 1):
        for j in range(n): q, e = (j + 1) % n, (i + 1) % m; f.append((i * n + j, i * n + q, e * n + q, e * n + j))
    if not closed: f.append(tuple(reversed(range(n)))); f.append(tuple((m - 1) * n + j for j in range(n)))
    add(v, f, mat, bones, color, bevel=0, both=both, **k)

def bolt(at, out, bones, r=.0055, both=True):
    if PHONE: return
    out = np.array(out, float); out /= np.linalg.norm(out)
    lathe(np.array(at) - out * .004, out, [(0, r), (.0065, r), (.0065, r * .55), (.0045, r * .5)], METAL, bones, STEEL, n=8, both=both, bevel=0, smooth=False)

def on(S, u, t, off): return S(u, t) + normal(S, u, t, .004, .5) * off, normal(S, u, t, .004, .5)

def along(P, names, joints, blend):
    """Weights that pass from bone to bone around the heights of the joints."""
    def f(p):
        y = p[:, 1]; w = [np.ones(len(p))]
        for j, b in zip(joints, blend):
            s = smoothstep(j + b, j - b, y) if joints[0] > joints[-1] or len(joints) == 1 else smoothstep(j - b, j + b, y)
            w = [*w[:-1], w[-1] * (1 - s), w[-1] * s]
        return list(zip(names, w))
    return f
def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def finish(title='SUIT', extras=None):
    """Bevels, bakes and writes every part."""
    NAMES = list(BONES)
    scene = bpy.context.scene
    verts, norms, index, mats, masks, colors, uvs, tri_parts, all_f, all_v, count = [], [], [], [], [], [], [], [], [], [], 0
    jointsOut, weightsOut = [], []
    for n, part in enumerate(PARTS):
        mesh = bpy.data.meshes.new(str(n)); mesh.from_pydata([tuple(v) for v in part['v']], [], part['f'])
        if OPT['weld']: bm = bmesh.new(); bm.from_mesh(mesh); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.to_mesh(mesh); bm.free()
        if part['smooth']: mesh.polygons.foreach_set('use_smooth', np.ones(len(mesh.polygons), bool))
        if part['uv']:
            layer = mesh.uv_layers.new(name='uv')
            for l in mesh.loops: layer.data[l.index].uv = part['uv'][l.vertex_index]
        ob = bpy.data.objects.new(str(n), mesh); scene.collection.objects.link(ob)
        if part['bevel'] > 0:
            m = ob.modifiers.new('b', 'BEVEL'); m.width = part['bevel']; m.segments = part['segs']; m.limit_method = 'ANGLE'; m.angle_limit = rad(part['angle']); m.use_clamp_overlap = True
            ob.modifiers.new('w', 'WEIGHTED_NORMAL').keep_sharp = False
        elif part['smooth'] and part['mat'] in (METAL, CERAMIC, GLOW):
            mesh.set_sharp_from_angle(angle=rad(40))
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    for n, part in enumerate(PARTS):
        ev = bpy.data.objects[str(n)].evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
        nl, nt = len(me.loops), len(me.loop_triangles)
        vi = np.empty(nl, int); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        no = np.empty(nl * 3); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
        tr = np.empty(nt * 3, int); me.loop_triangles.foreach_get('loops', tr)
        uv = np.zeros((nl, 2))
        if part['uv'] and me.uv_layers: buf = np.empty(nl * 2); me.uv_layers[0].data.foreach_get('uv', buf); uv = buf.reshape(-1, 2)
        key = np.concatenate([vi[:, None], np.round(no * 200).astype(int), np.round(uv * 4096).astype(int)], 1)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
        p = co[vi[first]]; verts.append(p); norms.append(no[first]); uvs.append(uv[first]); t = inv[tr].reshape(-1, 3)
        index.append((part['mat'], t + count)); all_f.append(t + count); count += len(p)
        colors.append(np.tile(part['color'], (len(p), 1)))
        # How sharply the surface turns at each point: worn edges later show bare metal there.
        cn = np.zeros((len(co), 3)); np.add.at(cn, vi, no); spread = 1 - np.linalg.norm(cn, axis=1) / np.maximum(1, np.bincount(vi, minlength=len(co)))
        if part['bevel'] > 0:
            e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); L2 = np.linalg.norm(co[e[:, 0]] - co[e[:, 1]], axis=1)
            short = np.full(len(co), 9.); np.minimum.at(short, e[:, 0], L2); np.minimum.at(short, e[:, 1], L2); spread = np.maximum(spread, (short < part['bevel'] * 1.3).astype(float))
        rnd = (n * .61803) % 1
        masks.append(np.stack([np.ones(len(p)), spread[vi[first]], np.full(len(p), rnd), np.full(len(p), part['glow'])], 1))
        w = part['bones'](p) if callable(part['bones']) else [(part['bones'], np.ones(len(p)))]
        W = np.zeros((len(p), len(NAMES)))
        for name, x in w: W[:, NAMES.index(name)] += x
        top = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww /= ww.sum(1, keepdims=True); top[ww == 0] = 0
        jointsOut.append(top); weightsOut.append(ww); ev.to_mesh_clear()
    V, N, C, M, U, J, W = map(np.concatenate, (verts, norms, colors, masks, uvs, jointsOut, weightsOut)); F = np.concatenate(all_f)

    # Contact shade: how much of the space above each point is covered by the rest of the character. --draft uses fewer rays.
    tree = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(map(int, f)) for f in F])
    g = np.arange(RAYS) + .5; ph = np.arccos(np.sqrt(1 - g / RAYS)); th = math.pi * (1 + 5**.5) * g
    dirs = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1)
    _, uniq, back = np.unique(np.round(np.concatenate([V * 2000, N * 12], 1)).astype(int), axis=0, return_index=True, return_inverse=True)
    shade = np.empty(len(uniq))
    for k, i in enumerate(uniq):
        n = N[i]; a = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(n, a); o = Vector(V[i] + n * .0015); hit = 0.
        for d in dirs @ np.stack([a, b, n]):
            r = tree.ray_cast(o, Vector(d), .30)
            if r[0] is not None: hit += 1 - (r[3] / .30) ** .7
        shade[k] = 1 - hit / RAYS
    M[:, 0] = shade[back.reshape(-1)]

    # Shapes the body can take: the chest filling with air, and the armour opening to brace.
    def bump(p, c, r): return np.exp(-(((p - np.array(c)) / np.array(r)) ** 2).sum(1))
    breath = N * 0; k = bump(V, (0, BONES['upper'][1][1], .06), (.26, .16, .22)) * (V[:, 2] > -.12); breath[:, 2] = k * .016; breath[:, 1] = k * .007; breath[:, 0] = np.sign(V[:, 0]) * k * .006
    brace = np.zeros_like(N); at = 0
    for v, part in zip(verts, PARTS):
        s = slice(at, at + len(v)); at += len(v)
        if part['mat'] in (CERAMIC, DECAL) and part['bones'] in ('thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'arm.L', 'arm.R', 'fore.L', 'fore.R', 'chest', 'spine'):
            a = BONES[part['bones']][1]; c = v.mean(0); out = c - a; out[1] = 0; l = np.linalg.norm(out); brace[s] = out / l * .013 if l > 1e-6 else 0

    order = sorted(index, key=lambda q: q[0]); groups = []; flat = []; start = 0
    for mat in range(6):
        t = [f for m, f in order if m == mat]
        if t: t = np.concatenate(t).reshape(-1); groups.append((mat, start, len(t))); flat.append(t); start += len(t)
    blobs = dict(position=V.astype('<f4'), normal=N.astype('<f4'), color=C.astype('<f4'), mask=M.astype('<f4'), uv=U.astype('<f4'), joints=J.astype('<u2'), weights=W.astype('<f4'), breath=breath.astype('<f4'), brace=brace.astype('<f4'), index=np.concatenate(flat).astype('<u4'))
    info = dict(extras=extras or {}, bones=[dict(name=n, parent=BONES[n][0], at=BONES[n][1].round(5).tolist()) for n in NAMES], groups=groups, vertices=len(V), triangles=len(F), blobs={})
    with open(f'{OUT}/suit.bin', 'wb') as f:
        for name, a in blobs.items(): info['blobs'][name] = [f.tell(), a.nbytes]; f.write(a.tobytes())
    json.dump(info, open(f'{OUT}/suit.json', 'w'))
    if '--draft' in sys.argv: print('LARGEST', sorted(((len(f), i, str(PARTS[i]['bones'])[:12], PARTS[i]['mat']) for i, f in enumerate(all_f)), reverse=True)[:14])
    print(f'{title} parts {len(PARTS)} vertices {len(V)} triangles {len(F)} bones {len(NAMES)} shade {shade.min():.2f}..{shade.max():.2f}')
