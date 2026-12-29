"""The site's still pictures, rendered with Blender's Cycles.

  blender -b -P design/rail/stills.py -- <scene> <out.png> [width] [samples] [wide]

`wide` frames the same scene for the first screen of a page: 12 by 5, the
subject right of the middle, the rail running from edge to edge.

They show the same rail as the live one: the section, the materials and the
lamps repeat components/world/rail-gl.ts and components/world/studio.ts.
"""
import bpy, math, sys, random
import numpy as np
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
SCENE, OUT = ARGS[0], ARGS[1]
WIDTH = int(ARGS[2]) if len(ARGS) > 2 else 1600
SAMPLES = int(ARGS[3]) if len(ARGS) > 3 else 96
WIDE = "wide" in ARGS[4:]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- materials ----------
def principled(name, **values):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    node = m.node_tree.nodes["Principled BSDF"]
    for key, value in values.items():
        node.inputs[key.replace("_", " ")].default_value = value
    return m, node

LIME, _ = principled("lime", Base_Color=(.60, 1, .0, 1), Roughness=.34, Coat_Weight=.35, Coat_Roughness=.08, Subsurface_Weight=.0)
COAL, coal = principled("coal", Base_Color=(.0125, .0135, .015, 1), Roughness=.5, Sheen_Weight=.16, Sheen_Roughness=.5)
METAL, _ = principled("metal", Base_Color=(.80, .83, .85, 1), Metallic=1.0, Roughness=.24)
RED, _ = principled("red", Base_Color=(1, .02, .012, 1), Roughness=.24, Coat_Weight=.6)
INK, _ = principled("ink", Base_Color=(.012, .014, .016, 1), Roughness=.4)
PAPER, _ = principled("paper", Base_Color=(.86, .85, .79, 1), Roughness=.6)
GLOW = bpy.data.materials.new("glow"); GLOW.use_nodes = True
GLOW.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (.61, 1, 0, 1)
GLOW.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.6
tree = COAL.node_tree
noise = tree.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 62; noise.inputs["Detail"].default_value = 4
bump = tree.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .22; bump.inputs["Distance"].default_value = .02
tree.links.new(noise.outputs["Fac"], bump.inputs["Height"]); tree.links.new(bump.outputs["Normal"], coal.inputs["Normal"])

def mesh(name, verts, faces, mats, slots=None, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v) for v in verts], [], faces)
    for m in mats: data.materials.append(m)
    if slots is not None: data.polygons.foreach_set("material_index", slots)
    if smooth: data.polygons.foreach_set("use_smooth", [True] * len(data.polygons))
    data.update()
    o = bpy.data.objects.new(name, data); scene.collection.objects.link(o)
    return o

# ---------- the rail ----------
HALF = [(0,0),(.26,0),(.48,.012),(.64,.062),(.745,.155),(.8,.265),(.822,.35),(.85,.415),(.9,.445),(.955,.42),(.99,.345),(1,.23),(.965,.05),(.855,-.095),(.66,-.175),(.36,-.205),(0,-.212)]
EDGE = 6

def spline(times, values):
    n = len(times); bend = np.zeros(n); upper = np.zeros(n)
    for i in range(1, n - 1):
        a, b = times[i] - times[i-1], times[i+1] - times[i]
        pull = 6 * ((values[i+1] - values[i]) / b - (values[i] - values[i-1]) / a)
        down = 2 * (a + b) - a * upper[i-1]
        upper[i] = b / down; bend[i] = (pull - a * bend[i-1]) / down
    bend[-1] = 0
    for i in range(n - 2, -1, -1): bend[i] -= upper[i] * bend[i+1]
    def at(t):
        i = min(max(int(np.searchsorted(times, t) - 1), 0), n - 2)
        h = times[i+1] - times[i]; f = (t - times[i]) / h; a = 1 - f
        return a*values[i] + f*values[i+1] + ((a**3 - a)*bend[i] + (f**3 - f)*bend[i+1]) * h*h/6
    return at

class Path:
    """knots: (x, y, z, roll degrees, width). The bed looks up at roll 0."""
    def __init__(self, knots, step=.045, up=(0, 0, 1)):
        k = [tuple(q) + (0, 1)[len(q) - 3:] if len(q) < 5 else tuple(q) for q in knots]
        times = [0.0]
        for a, b in zip(k, k[1:]): times.append(times[-1] + max(math.dist(a[:3], b[:3]), 1e-3) ** .62)
        runs = [spline(times, [q[c] for q in k]) for c in range(5)]
        dense = np.array([[run(t) for run in runs] for t in np.linspace(0, times[-1], 2400)])
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(dense[:, :3], axis=0), axis=1))])
        self.length = along[-1]
        self.knots = [float(np.interp(t, np.linspace(0, times[-1], 2400), along)) for t in times]
        n = max(8, int(self.length / step)); s = np.linspace(0, self.length, n)
        d = np.stack([np.interp(s, along, dense[:, c]) for c in range(5)], 1)
        self.s, self.p, self.w = s, d[:, :3], d[:, 4]
        t = np.gradient(self.p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
        # Carry the frame along, then lean it back towards `up`, so loops do not flip.
        up = np.array(up, float); nrm = []
        last = up - t[0] * up.dot(t[0]); last /= np.linalg.norm(last)
        for i in range(n):
            v = last - t[i] * last.dot(t[i])
            want = up - t[i] * up.dot(t[i]); size = np.linalg.norm(want)
            if size > .25: v = v / np.linalg.norm(v) + want / size * .12
            v /= np.linalg.norm(v); nrm.append(v); last = v
        nrm = np.array(nrm); side = np.cross(t, nrm)
        r = np.radians(d[:, 3])[:, None]
        self.n = nrm * np.cos(r) + side * np.sin(r); self.t = t; self.b = np.cross(self.t, self.n)
    def at(self, s):
        i = int(np.clip(np.searchsorted(self.s, s), 0, len(self.s) - 1))
        return self.p[i], self.t[i], self.n[i], self.b[i], self.w[i]

def through(*knots):
    """A rail that enters and leaves the picture: straight on at both ends."""
    def beyond(a, b, d):
        v = np.array(a[:3], float) - np.array(b[:3], float); v *= d / np.linalg.norm(v); v[2] *= .35
        return tuple(np.array(a[:3], float) + v) + tuple(a[3:])
    reach = 9 if WIDE else 2
    return Path([beyond(knots[0], knots[1], reach), *knots, beyond(knots[-1], knots[-2], reach)])

def rail(path, name="rail", tip=False, marks=True, start=0.0, end=None, closed=False):
    loop = [(b, n) for b, n in HALF] + [(-b, n) for b, n in HALF[-2:0:-1]]
    R = len(loop); end = path.length if end is None else end
    keep = [i for i, s in enumerate(path.s) if start <= s <= end]
    verts, faces, slots = [], [], []
    for i in keep:
        half = path.w[i] / 2; left = end - path.s[i]
        size = 1.0
        if tip:
            cap, neck = half * 1.4, half * 8
            f = min(max((left - cap * .6) / (neck - cap * .6), 0), 1); size = .17 + .83 * f * f * (3 - 2 * f)
        for b, n in loop:
            verts.append(path.p[i] + (path.b[i] * b + path.n[i] * n) * half * size)
    M = len(keep)
    for i in range(M if closed else M - 1):
        for k in range(R):
            q = (k + 1) % R; j = (i + 1) % M
            faces.append((i*R + k, i*R + q, j*R + q, j*R + k))
            inner = min(k, q) < EDGE and max(k, q) <= EDGE or (k >= R - EDGE and (q >= R - EDGE or q == 0))
            slots.append(1 if inner else 0)
    if not closed:
        faces.append(tuple(range(R))[::-1]); slots.append(0)
        faces.append(tuple((M - 1) * R + k for k in range(R))); slots.append(0)
    o = mesh(name, verts, faces, [COAL, LIME], slots)
    sub = o.modifiers.new("fine", "SUBSURF"); sub.levels = sub.render_levels = 1
    if tip:
        i = keep[-1]; half = path.w[i] / 2
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1, location=tuple(path.p[i] + path.t[i] * half * .34 + path.n[i] * half * .03))
        ball = bpy.context.object; ball.scale = (half * .74, half * .32, half * .32)
        ball.rotation_mode = "QUATERNION"; ball.rotation_quaternion = Vector(path.t[i]).to_track_quat("X", "Z")
        ball.data.materials.append(RED); bpy.ops.object.shade_smooth()
    if marks:
        gap = 3.1; s = start + gap * .6
        while s < end - gap * .5:
            p, t, n, b, w = path.at(s); h = w / 2
            chevron(p, t, n, b, h); s += gap * w
    return o

def chevron(p, t, n, b, h):
    """A thin inlay pressed into the bed."""
    pts = [(-.40, -.30), (0, .06), (.40, -.30)]; thick = .055; verts = []
    for lift in (.004, .016):
        for (x, y) in pts: verts.append(p + (b * x + t * (y + thick)) * h + n * h * lift)
        for (x, y) in pts: verts.append(p + (b * x + t * (y - thick)) * h + n * h * lift)
    top = [(6, 9, 10, 7), (7, 10, 11, 8)]
    mesh("mark", verts, top, [MARK], None, False)

MARK, _ = principled("mark", Base_Color=(.36, .62, .0, 1), Roughness=.4)

def rounded(size, bevel, mat, name="box", segments=6):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(scale=True)
    m = o.modifiers.new("edge", "BEVEL"); m.width = bevel; m.segments = segments; m.limit_method = "NONE"
    o.data.materials.append(mat); bpy.ops.object.shade_smooth()
    return o

FONT = None
def write(text, size, mat, depth=.004, bold=.02):
    global FONT
    if FONT is None:
        try: FONT = bpy.data.fonts.load(bpy.path.abspath(FONT_FILE))
        except Exception: FONT = False
    c = bpy.data.curves.new("text", "FONT"); c.body = text; c.size = size; c.extrude = depth
    c.offset = bold * size  # Blender only knows the regular cut of the variable font.
    c.align_x = "CENTER"; c.align_y = "CENTER"
    if FONT: c.font = FONT
    o = bpy.data.objects.new("text", c); scene.collection.objects.link(o); c.materials.append(mat)
    return o
import os
FONT_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "public/fonts/Unbounded.variable.woff2")

def parcel(path, s, mat=None, length=1.0, lamp=LIME):
    p, t, n, b, w = path.at(s); h = w / 2
    long_, wide, high = 1.32 * w * length, .68 * w, .235 * w
    o = rounded((long_, wide, high), .07 * w, mat or METAL, "parcel")
    m = np.eye(4); m[:3, 0] = t; m[:3, 1] = -b; m[:3, 2] = n; m[:3, 3] = p + n * (high / 2 + .012 * w)
    from mathutils import Matrix
    o.matrix_world = Matrix(m.tolist())
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.066 * w, depth=.02 * w); dot = bpy.context.object
    dot.data.materials.append(lamp); m2 = m.copy(); m2[:3, 3] = p + t * (long_ / 2 - .16 * w) + n * (high + .012 * w); dot.matrix_world = Matrix(m2.tolist())
    return o

def ring(center, normal, radius, thick, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thick, major_segments=128, minor_segments=32, location=center)
    o = bpy.context.object; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(normal).to_track_quat("Z", "Y")
    o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return o

# ---------- the studio ----------
def area(location, target, size, power, colour=(1, 1, 1)):
    d = bpy.data.lights.new("lamp", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y = size; d.energy = power; d.color = colour
    o = bpy.data.objects.new("lamp", d); scene.collection.objects.link(o); o.location = location
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector(location) - Vector(target)).to_track_quat("Z", "Y")
    return o

def studio(center=(0, 0, 0), reach=9.0, power=1.0):
    c = Vector(center); k = reach
    area(c + Vector((-.62, -.34, 1.0)) * k, c, (k * 1.0, k * .7), 1150 * power * (k / 9) ** 2, (1, .985, .96))
    area(c + Vector((1.05, -.15, .55)) * k, c, (k * .28, k * 1.5), 420 * power * (k / 9) ** 2, (.93, .98, 1))
    area(c + Vector((.15, 1.0, .62)) * k, c, (k * 1.7, k * .3), 620 * power * (k / 9) ** 2)
    world = bpy.data.worlds.new("sky"); scene.world = world; world.use_nodes = True
    bg = world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.9, .95, 1, 1); bg.inputs[1].default_value = .2
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, FLOOR)); floor = bpy.context.object; floor.is_shadow_catcher = True

FLOOR = 0.0
SUBJECT = (.60, .50) # where the subject stands in a wide picture
TURN = -15 # the wide view goes round the subject, which levels the rail
def camera(eye, target, lens=70, aspect=4/3, wide=1.0):
    if WIDE:
        # Same height of view, further away: straight lines stay straight.
        way = (np.array(eye, float) - np.array(target, float)) * 1.55; c, s_ = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))
        eye = tuple(np.array(target, float) + np.array([way[0] * c - way[1] * s_, way[0] * s_ + way[1] * c, way[2]]))
        lens *= 1.55 * aspect / 2.4 * wide; aspect = 2.4
    d = bpy.data.cameras.new("eye"); d.lens = lens; o = bpy.data.objects.new("eye", d); scene.collection.objects.link(o)
    o.location = eye; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector(eye) - Vector(target)).to_track_quat("Z", "Y")
    if WIDE: d.shift_x = .5 - SUBJECT[0]; d.shift_y = (.5 - SUBJECT[1]) / aspect
    scene.camera = o; scene.render.resolution_x = WIDTH; scene.render.resolution_y = int(WIDTH / aspect)

def aim(across, down, z):
    """The point at height `z` that a wide picture shows `across` and `down` its frame (0 to 1)."""
    o = scene.camera; d = o.data; bpy.context.view_layer.update(); aspect = scene.render.resolution_x / scene.render.resolution_y
    ray = o.matrix_world.to_3x3() @ Vector(((across - .5 + d.shift_x) * 36 / d.lens, ((.5 - down) / aspect + d.shift_y) * 36 / d.lens, -1))
    at = o.location + ray * ((z - o.location.z) / ray.z); return at.x, at.y, z

def fill(o, part=.9):
    """Frames an object or a list of them: `part` of the picture's width or height."""
    o = o if isinstance(o, list) else [o]
    from bpy_extras.object_utils import world_to_camera_view as seen
    cam = scene.camera
    for _ in range(3):
        bpy.context.view_layer.update()
        spots = [one.matrix_world @ v.co for one in o for v in one.data.vertices]
        q = np.array([tuple(seen(scene, cam, v))[:2] for v in spots[::max(1, len(spots) // 6000)]])
        lo, hi = q.min(0), q.max(0); aspect = scene.render.resolution_y / scene.render.resolution_x
        cam.data.shift_x += (lo[0] + hi[0]) / 2 - .5; cam.data.shift_y += ((lo[1] + hi[1]) / 2 - .5) * aspect
        cam.data.lens *= part / max(hi - lo)

def render():
    r = scene.render; r.engine = "CYCLES"; c = scene.cycles
    prefs = bpy.context.preferences.addons["cycles"].preferences; prefs.compute_device_type = "METAL"; prefs.get_devices()
    for d in prefs.devices: d.use = d.type != "CPU"
    c.device = "GPU"; c.samples = SAMPLES; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 7; c.glossy_bounces = 5; c.diffuse_bounces = 4
    c.sample_clamp_indirect = 6
    r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"; scene.view_settings.exposure = 0
    r.filepath = OUT; r.resolution_percentage = 100
    bpy.ops.render.render(write_still=True)

# ---------- countries ----------
def relief(name, size=4.6, cells=620):
    """A country as a slab of terraces: graphite steps with lime edges, water in platinum."""
    import json
    data = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "countries.json")))[name]
    ring_ = np.array(data["outline"], float).reshape(-1, 2)
    mid = (ring_.max(0) + ring_.min(0)) / 2; squeeze = math.cos(math.radians(mid[1]))
    def flat(q): return (np.asarray(q, float) - mid) * np.array([squeeze, 1])
    p = flat(ring_); k = size / (p.max(0) - p.min(0)).max(); p = p * k
    # Round the corners of the coarse outline: walk it evenly, then soften.
    closed = np.vstack([p, p[:1]]); run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(closed, axis=0), axis=1))])
    M = 420; at = np.linspace(0, run[-1], M, endpoint=False); p = np.stack([np.interp(at, run, closed[:, c]) for c in (0, 1)], 1)
    w = np.exp(-.5 * (np.arange(-16, 17) / 5.2) ** 2); w /= w.sum()
    p = sum(np.roll(p, i - 16, 0) * w[i] for i in range(33))
    lim = np.abs(p).max(0) + .35; nx = cells; ny = int(cells * lim[1] / lim[0])
    X, Y = np.meshgrid(np.linspace(-lim[0], lim[0], nx), np.linspace(-lim[1], lim[1], ny))
    pts = np.stack([X.ravel(), Y.ravel()], 1)
    best = np.full(len(pts), 1e9); inside = np.zeros(len(pts), bool)
    A, B = p, np.roll(p, -1, 0)
    for a, b in zip(A, B):
        d = b - a; t = np.clip(((pts - a) @ d) / max(d @ d, 1e-12), 0, 1)
        best = np.minimum(best, np.linalg.norm(pts - a - t[:, None] * d, axis=1))
        hit = (a[1] > pts[:, 1]) != (b[1] > pts[:, 1])
        with np.errstate(divide="ignore", invalid="ignore"):
            inside ^= hit & (pts[:, 0] < (b[0] - a[0]) * (pts[:, 1] - a[1]) / (b[1] - a[1]) + a[0])
    sdf = np.where(inside, best, -best)
    hill = np.zeros(len(pts)); water = np.zeros(len(pts))
    for lon, lat, r, h in data["marks"]:
        c = flat([lon, lat]) * k; d2 = ((pts - c) ** 2).sum(1) / (r * k) ** 2
        if h > 0: hill = hill + h * np.exp(-d2 * .55)
        else: water = np.maximum(water, np.exp(-d2 * .62))
    rng = np.random.default_rng(7); wave = np.zeros(len(pts))
    for i in range(9):
        ang, f = rng.uniform(0, 6.28), rng.uniform(.8, 2.4); wave += np.sin(pts @ np.array([math.cos(ang), math.sin(ang)]) * f + rng.uniform(0, 6.28)) / 9
    field = np.clip(sdf / .9, 0, 1) * .42 + hill * .8 + wave * .32
    xs, ys = np.linspace(-lim[0], lim[0], nx), np.linspace(-lim[1], lim[1], ny)
    grid = lambda v: v.reshape(ny, nx)
    # Water stays off the coast; every terrace stays off the water and the edge.
    shore = np.minimum(water - .5, (sdf - .1) * 2)
    lakes = contours(grid(shore), xs, ys)
    plate([p], 0, .30, name)
    plate([p, *lakes], .30, .42, name)
    if lakes: plate(contours(grid(shore + .03), xs, ys), .285, .315, name, LAKE, LAKE)
    level = np.full(len(pts), .42)
    for i, c in enumerate((.30, .52, .74, .96, 1.18)):
        cut = np.minimum(np.minimum(field - c, (sdf - .16) * 1.4), (.44 - water) * 1.2)
        rings = contours(grid(cut), xs, ys)
        if rings: plate(rings, .42 + .105 * i, .42 + .105 * (i + 1), name)
        level = np.where(cut > 0, .42 + .105 * (i + 1), level)
    c = flat(data["city"]) * k; i = int(np.argmin(((pts - c) ** 2).sum(1)))
    return [o for o in bpy.data.objects if o.name.startswith(name)], np.array([c[0], c[1], float(level[i])])

def contours(F, xs, ys, soft=3.2, least=.05):
    """Closed lines where F crosses zero, walked evenly and smoothed."""
    F = np.pad(F, 1, constant_values=-1e-3)
    dx, dy = xs[1] - xs[0], ys[1] - ys[0]
    X, Y = np.concatenate([[xs[0] - dx], xs, [xs[-1] + dx]]), np.concatenate([[ys[0] - dy], ys, [ys[-1] + dy]])
    up = F > 0; kind = up[:-1, :-1] * 1 + up[:-1, 1:] * 2 + up[1:, 1:] * 4 + up[1:, :-1] * 8
    links = {}
    def cross(a, b):
        (i, j), (m, n) = a, b; t = F[i, j] / (F[i, j] - F[m, n])
        return (X[j] + t * (X[n] - X[j]), Y[i] + t * (Y[m] - Y[i]))
    table = {1: [(3, 0)], 2: [(0, 1)], 3: [(3, 1)], 4: [(1, 2)], 5: [(3, 0), (1, 2)], 6: [(0, 2)], 7: [(3, 2)], 8: [(2, 3)], 9: [(2, 0)], 10: [(0, 1), (2, 3)], 11: [(2, 1)], 12: [(1, 3)], 13: [(1, 0)], 14: [(0, 3)]}
    spots = {}
    for i, j in zip(*np.nonzero((kind > 0) & (kind < 15))):
        sides = [((i, j), (i, j + 1)), ((i, j + 1), (i + 1, j + 1)), ((i + 1, j), (i + 1, j + 1)), ((i, j), (i + 1, j))]
        for a, b in table[int(kind[i, j])]:
            for s_ in (a, b): spots.setdefault(sides[s_], cross(*sides[s_]))
            links.setdefault(sides[a], []).append(sides[b]); links.setdefault(sides[b], []).append(sides[a])
    out, seen = [], set()
    for start in links:
        if start in seen: continue
        line, at, last = [], start, None
        while at not in seen:
            seen.add(at); line.append(spots[at]); ways = [n for n in links[at] if n != last]
            if not ways: break
            last, at = at, ways[0]
        q = np.array(line)
        if len(q) < 12: continue
        size = abs(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - q[:, 1] * np.roll(q[:, 0], -1))) / 2
        if size < least: continue
        ring_ = np.vstack([q, q[:1]]); run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring_, axis=0), axis=1))])
        n = max(48, int(run[-1] / .03)); at_ = np.linspace(0, run[-1], n, endpoint=False)
        q = np.stack([np.interp(at_, run, ring_[:, c]) for c in (0, 1)], 1)
        w = np.exp(-.5 * (np.arange(-12, 13) / soft) ** 2); w /= w.sum()
        out.append(sum(np.roll(q, i - 12, 0) * w[i] for i in range(25)))
    return out

LAKE, _ = principled("lake", Base_Color=(.34, .38, .41, 1), Metallic=1.0, Roughness=.4)

def plate(rings, low, high, name, top=None, side=None):
    """A flat sheet cut along the given lines: graphite face, lime edge."""
    curve = bpy.data.curves.new(name, "CURVE"); curve.dimensions = "2D"; curve.fill_mode = "BOTH"
    curve.extrude = (high - low) / 2 - .008; curve.bevel_depth = .008; curve.bevel_resolution = 2; curve.offset = -.008
    for q in rings:
        line = curve.splines.new("POLY"); line.points.add(len(q) - 1); line.use_cyclic_u = True
        line.points.foreach_set("co", np.column_stack([q, np.zeros(len(q)), np.ones(len(q))]).ravel())
    o = bpy.data.objects.new(name, curve); o.location.z = (low + high) / 2; scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    data.materials.clear(); data.materials.append(top or COAL); data.materials.append(side or LIME)
    flat_ = np.zeros(len(data.polygons) * 3); data.polygons.foreach_get("normal", flat_)
    data.polygons.foreach_set("material_index", np.where(np.abs(flat_[2::3]) > .9, 0, 1).tolist())
    solid = bpy.data.objects.new(name, data); solid.location.z = (low + high) / 2; scene.collection.objects.link(solid)
    return solid

def pin(at, k=1.0):
    from mathutils import Matrix
    x, y, z = at
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.2 * k, depth=.12 * k, location=(x, y, z + .06 * k)); a = bpy.context.object
    m = a.modifiers.new("e", "BEVEL"); m.width = .03 * k; m.segments = 5; a.data.materials.append(METAL); bpy.ops.object.shade_smooth_by_angle(angle=.9)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.12 * k, location=(x, y, z + .2 * k)); b = bpy.context.object
    b.data.materials.append(RED); bpy.ops.object.shade_smooth()

def country(name):
    def build():
        slabs, city = relief(name); pin(city)
        studio((0, 0, .3), 7, .9); camera((1.1, -7.9, 8.6), (0, -.05, .25), 62, 960 / 840); fill(slabs, .9)
    return build

# ---------- scenes ----------
def box(size, at, turn_, corner=.62):
    """Our own part of the way: rails run in through one side and out through the other."""
    slab(size, at, METAL, corner, turn_, .26)
    ring((at[0], at[1], at[2] + size[2] / 2 + .01), (0, 0, 1), .62, .1, LIME)

def payins():
    camera((1.2, -14.5, 12.2), (.35, -.75, .6), 58, 1.36, 1.06)
    main = Path([(-.6, 0, .62, 0, 1.62), (1.7, .06, .62, 0, 1.62), (3.4, .1, .6, 4, 1.62), (5.4, .5, .72, 8, 1.62), *([(*aim(1.0, .235, 1.2), 4, 1.62), (*aim(1.3, .15, 1.6), 4, 1.62)] if WIDE else [(8.6, 1.7, 1.3, 4, 1.62)])])
    rail(main); parcel(main, 4.1); parcel(main, 7.8); gates_ = (-1.98, -.66, .66, 1.98)
    box((2.5, 5.7, 1.5), (0, 0, .78), 0)
    for i, (y, z, r, far) in enumerate([(-2.9, 1.0, -14, 1.0), (-1.05, 1.5, -5, 1.4), (1.15, 1.9, 6, 1.9), (3.3, 2.4, 16, 2.6)]):
        # In a wide picture every branch leaves by the left side, none by the top.
        off = [(*aim(-.3, .84 - i * .24, .9), 0, .86), (*aim(0, .79 - i * .205, .9), 0, .86), (*aim(.2, .70 - i * .165, 1.0), r * .5, .86)] if WIDE else [(-9.6, y * 1.7, z + far, r, .86), (-6.4, y * 1.35, z + far * .5, r, .86)]
        q = Path([*off, (-3.6, y * (.86 if WIDE else .92), .9 if WIDE else z * .7 + .2, r * .7, .86), (-1.9, gates_[i], .64, 0, .86), (-.6, gates_[i], .62, 0, .86)])
        rail(q); parcel(q, q.length - 3.4 - (i * 2.13) % 4.6)
    studio((0, 0, .6), 10)

def payouts():
    camera((.6, -13.6, 12.6), (.1, -1.1, .4), 58, 1.0)
    way = -.42 if WIDE else -.47; c, d = math.cos(way), math.sin(way); ahead = np.array([c, d, 0]); side = np.array([-d, c, 0]); base = np.array([-.55, .52, 0])
    def at(x, y, z): return tuple(base + ahead * x + side * y + np.array([0, 0, z]))
    main = Path([*([(*aim(-.3, .2, 1.6), 0, 1.62), (*aim(0, .245, 1.6), 0, 1.62), (*aim(.26, .30, 1.6), 0, 1.62)] if WIDE else [(-7.4, 3.4, 3.1, 8, 1.62), (-4.6, 2.5, 2.0, 4, 1.62)]), (*at(-2.5, 0, .8), 0, 1.62), (*at(0, 0, .62), 0, 1.62)])
    rail(main); parcel(main, main.length - 4.2); gates_ = (-1.32, 0, 1.32)
    box((2.5, 4.4, 1.5), at(0, 0, .78), way)
    for i, (off, turn_, r) in enumerate([(-1.32, -1.9, 12), (0, .35, 0), (1.32, 2.7, -12)]):
        ks = [(*at(.4, off, .62), 0, .9), (*at(1.5, off, .62), 0, .9)]
        for x, k in ((3.6, 1.7), *(() if WIDE else ((6.2, 2.7), (9.6, 4.2)))): ks.append((*at(x, off * min(k, 1.7) + turn_ * (k - 1) * .82, .5), r, .9))
        if WIDE: ks += [(*aim(x, (.80, .5, .22)[i] + (x - 1) * (.42, .09, -.24)[i], .45), 0, .9) for x in (.86, 1.0, 1.3)]
        q = Path(ks); rail(q); parcel(q, 3.0 + (i * 1.57) % 3)
    studio((0, 0, .6), 10)

def settlement():
    camera((-1.2, -15.2, 11.2), (-.35, -.35, 1.75), 58, 1.0)
    turns, r0 = 2.25, 2.25; knots = [*([(*aim(-.3, .42, 1.2), 14, 1.05), (*aim(0, .36, 1.9), 16, 1.05), (*aim(.24, .26, 3.3), 10, 1.05)] if WIDE else [(-9.6, 4.4, 5.6, 0, 1.05), (-6.2, 3.7, 4.95, -8, 1.05)]), (-2.9, 2.75, 4.3, -14, 1.05)]
    n = int(turns * 8)
    for i in range(n + 1):
        a = math.pi / 2 - i / 8 * 2 * math.pi; f = i / n
        knots.append((r0 * math.cos(a), r0 * math.sin(a), 3.95 - 3.0 * f, -14, 1.05))
    q = Path(knots); rail(q); [parcel(q, q.length - s) for s in (30.4, 22.8, 15.2, *((39,) if WIDE else ()))]
    rounded((6.6, 6.6, .46), .2, METAL, "base", 10).location = (0, 0, .23)
    bpy.ops.mesh.primitive_cylinder_add(vertices=160, radius=1.12, depth=4.6, location=(0, 0, 2.5)); post = bpy.context.object
    m = post.modifiers.new("edge", "BEVEL"); m.width = .3; m.segments = 10; post.data.materials.append(COAL); bpy.ops.object.shade_smooth_by_angle(angle=.9)
    ring((0, 0, 4.8), (0, 0, 1), .62, .07, LIME)
    studio((0, 0, 1.8), 10)

def tube(points, thick, mat, closed=False, name="tube"):
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = thick; c.bevel_resolution = 10; c.resolution_u = 16
    sp = c.splines.new("BEZIER"); sp.bezier_points.add(len(points) - 1); sp.use_cyclic_u = closed
    for b, p in zip(sp.bezier_points, points): b.co = p; b.handle_left_type = b.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, c); scene.collection.objects.link(o); c.materials.append(mat); return o

def ball(at, r, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=at); o = bpy.context.object
    o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return o

def slab(size, at, mat, corner, turn_=0.0, bevel=.06):
    """A slab with round corners seen from above."""
    o = rounded((1, 1, 1), 0, mat, "slab"); bpy.data.objects.remove(o)
    w, d, h = size; ring_ = []
    for q in range(4):
        cx, cy = (1 if q in (0, 3) else -1) * (w / 2 - corner), (1 if q < 2 else -1) * (d / 2 - corner)
        for i in range(13): a = (q + i / 12) * math.pi / 2; ring_.append((cx + corner * math.cos(a), cy + corner * math.sin(a)))
    n = len(ring_); v = [(x, y, -h / 2) for x, y in ring_] + [(x, y, h / 2) for x, y in ring_]
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh("slab", v, f, [mat]); m = o.modifiers.new("e", "BEVEL"); m.width = bevel; m.segments = 6; m.limit_method = "ANGLE"; m.angle_limit = .7
    o.location = at; o.rotation_euler = (0, 0, turn_); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=.7); return o

def view(eye, target, lens=58, aspect=1.12, wide=1.0): camera(eye, target, lens, aspect, wide)

def unknown():
    q = through((-8.4, 2.6, .9, 0, 1.5), (-4.6, 1.5, .62, 0, 1.5), (0, 0, .5, 0, 1.5), (4.6, -1.5, .62, 0, 1.5), (8.4, -3.0, 1.0, 0, 1.5))
    rail(q); parcel(q, q.knots[3] - 3.9)
    a = math.atan2(-1.5, 4.6)
    slab((3.5, 3.0, 2.3), (0, 0, 1.2), COAL, .7, a, .3)
    for k in (-1, 1): slab((.06, 1.72, 1.02), (math.cos(a) * 1.75 * k, math.sin(a) * 1.75 * k, .82), INK, .02, a, .01)
    t = write("?", 2.7, LIME, .06); t.location = (.05, .05, 2.42); t.rotation_euler = (0, 0, math.radians(TURN) if WIDE else a)
    studio((0, 0, .8), 10); view((1.4, -13.4, 10.6), (0, -.1, .85), wide=1.36)

def gates():
    q = through((-9.0, 3.4, .6, 0, 1.4), (-5.0, 1.7, .5, 0, 1.4), (-1.6, .9, .5, 0, 1.4), (1.8, -.3, .5, 0, 1.4), (5.4, -1.0, .5, 0, 1.4), (9.0, -2.6, .7, 0, 1.4))
    rail(q); first, last = q.knots[1], q.knots[-2]; parcel(q, first + (last - first) * .345)
    for i, f in enumerate((.29, .44, .59, .74)):
        p, t, n, b, w = q.at(first + (last - first) * f); pts = []
        for x, z in ((-1.18, -.45), (-1.18, .95), (-.7, 1.55), (.7, 1.55), (1.18, .95), (1.18, -.45)): pts.append(tuple(p + b * x + np.array([0, 0, 1]) * z))
        tube(pts, .115, METAL); ball(tuple(p + np.array([0, 0, 1.78])), .17, LIME if i < 1 else PAPER)
    studio((0, 0, .8), 10); view((2.6, -13.2, 9.8), (.1, 0, .85), wide=1.3)

def braces():
    def brace(k):
        pts = [(1.62, 3.15), (.72, 2.98), (.34, 2.25), (.33, 1.45), (.02, .84), (-.52, .5), (-.74, 0), (-.52, -.5), (.02, -.84), (.33, -1.45), (.34, -2.25), (.72, -2.98), (1.62, -3.15)]
        q = Path([(k * (x - 2.85), y, .42, 0, .84) for x, y in pts], .03); rail(q); return q
    parcel(brace(1), 2.5); parcel(brace(-1), 6.9)
    bar = Path([(-1.25, 0, .42, 0, 1.25), (0, 0, .42, 0, 1.25), (1.25, 0, .42, 0, 1.25)]); parcel(bar, 1.25, None, .92)
    studio((0, 0, .4), 9); view((1.2, -9.6, 11.4), (0, -.1, .3), 62)

def pair():
    for k, y in ((0, 1.02), (1, -1.02)):
        q = through((-9, y + 2.4, 1.0, 0, 1.4), (-5, y + .8, .5, 0, 1.4), (0, y, .42, 0, 1.4), (5, y - .8, .5, 0, 1.4), (9, y - 2.4, 1.0, 0, 1.4)); rail(q)
        mid = q.knots[3]
        for i, f in enumerate((-3.3, 0, 3.3)):
            if k and i == 2: continue
            parcel(q, mid + f, None, 1, RED if i == 2 else LIME)
            if not k and i < 2:
                p = q.at(mid + f)[0]; tube([(p[0], p[1] - .3, 1.0), (p[0] - .05, p[1] - 1.02, 1.42), (p[0] - .1, p[1] - 1.75, 1.0)], .075, LIME)
    studio((0, 0, .5), 10); view((1.4, -12.4, 10.4), (0, 0, .5), wide=1.34)

def signal():
    q = through((-8, 1.9, .7, 0, 1.6), (-4, .8, .45, 0, 1.6), (0, 0, .42, 0, 1.6), (4, -.8, .45, 0, 1.6), (8, -1.9, .7, 0, 1.6)); rail(q); parcel(q, q.knots[3])
    for i, r in enumerate((1.0, 1.75, 2.55)): ring((0, 0, 1.55 + i * .42), (.0, .0, 1), r, .11, LIME if i == 0 else METAL)
    ball((0, 0, 1.55), .26, LIME)
    studio((0, 0, 1), 10); view((1.4, -12.2, 9.0), (0, 0, 1.25), wide=1.3)

def loop():
    n, pts = 20, []
    for i in range(-5, n + 6):
        a = i / n * 2 * math.pi + .4; c, d = math.cos(a), math.sin(a); k = (abs(c) ** 2.6 + abs(d) ** 2.6) ** (-1 / 2.6)
        pts.append((4.5 * c * k, 2.55 * d * k, .5 + .16 * math.sin(a * 2), -9, 1.32))
    q = Path(pts); first, last = q.knots[5], q.knots[5 + n]; rail(q, start=first, end=last - .02, closed=True)
    for f in (.12, .3, .52, .7, .88): parcel(q, first + (last - first) * f)
    slab((4.5, 1.5, .5), (0, 0, .25), COAL, .7, 0, .12); t = write("90", 1.05, LIME, .03); t.location = (0, 0, .53)
    studio((0, 0, .4), 9); view((1.6, -12.0, 9.8), (0, -.1, .35), wide=1.12)

def link():
    for k in (-1, 1):
        q = Path([*([(k * 17, k * -6.0, 2.4, 0, 1.5)] if WIDE else []), (k * 8.4, k * -2.8, 1.5, 0, 1.5), (k * 4.6, k * -1.3, .8, 0, 1.5), (k * 1.9, k * -.35, .62, 0, 1.5), (k * .35, 0, .6, 0, 1.5)]); rail(q, marks=k < 0); parcel(q, q.length - 5.1)
    a = -.14
    slab((2.5, 2.4, 1.5), (0, 0, .78), METAL, .62, a, .26)
    for k in (-1, 1): slab((.05, 1.66, .86), (math.cos(a) * 1.25 * k, math.sin(a) * 1.25 * k, .74), INK, .02, a, .01)
    ring((0, 0, 1.54), (0, 0, 1), .62, .1, LIME)
    studio((0, 0, .6), 10); view((1.4, -12.6, 10.2), (0, 0, .6), wide=1.36)

def ask():
    pts = [(-1.62, 1.35), (-1.45, 2.35), (-.55, 3.0), (.6, 2.95), (1.45, 2.25), (1.5, 1.25), (.75, .45), (.08, -.25), (0, -1.35)]
    q = Path([(x, y - .3, .45, 0, 1.12) for x, y in pts], .03); rail(q); parcel(q, 3.3); ball((0, -2.85, .5), .5, RED)
    studio((0, 0, .4), 8); view((1.3, -8.8, 11.6), (0, -.12, .3), 62)

def digital():
    view((1.2, -12.8, 10.2), (.1, 0, .75), wide=1.32)
    q = through(*([(*aim(.02, .2, 1.3), 0, 1.6), (*aim(.27, .32, 1.1), 2, 1.6)] if WIDE else [(-8.6, 3.2, 2.6, 6, 1.6), (-4.6, 1.7, 1.5, 4, 1.6)]), (-.6, .3, .85, 0, 1.6), (3.4, -.6, .62, 0, 1.6), (8.2, -2.4, .7, 0, 1.6)); rail(q); z = q.knots[1]; parcel(q, z + 4.0)
    from mathutils import Matrix
    def ride(o, s, lift):
        p, t, n, b, w = q.at(s); m = np.eye(4); m[:3, 0] = t; m[:3, 1] = -b; m[:3, 2] = n; m[:3, 3] = p + n * lift; o.matrix_world = Matrix(m.tolist())
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=.56, depth=.34); c = bpy.context.object; m = c.modifiers.new("e", "BEVEL"); m.width = .07; m.segments = 6; c.data.materials.append(METAL); bpy.ops.object.shade_smooth_by_angle(angle=.8); ride(c, z + 7.1, .2)
    ride(ball((0, 0, 0), .5, METAL), z + 9.6, .52); ride(rounded((.86, .86, .86), .2, METAL), z + 12.1, .46)
    studio((0, 0, .8), 10)

def handset():
    # The phone hangs over the rail, as on the home page: the payment comes out from under it.
    from mathutils import Matrix
    q = Path([(-3.4, 1.6, .5, 0, 1.2), (-1.4, .75, .5, 0, 1.2), (1.2, .1, .55, 0, 1.2), (3.4, .3, .95, -6, 1.2), (5.6, .15, 1.15, 0, 1.2), (9, -1.6, 1.05, 0, 1.2), *([(16, -3.4, 1.0, 0, 1.2)] if WIDE else [])]); rail(q, start=1.2)
    parts = [slab((3.5, 6.9, .42), (0, 0, 0), METAL, .62, 0, .1), slab((3.22, 6.62, .04), (0, 0, .22), INK, .5, 0, .015)]
    t = write("150", .92, PAPER, .01); t.location = (0, .95, .26); parts.append(t)
    parts += [slab((2.5, .7, .06), (0, -2.35, .25), LIME, .34, 0, .02), slab((1.18, .5, .05), (-.66, -1.45 - 1.62, .25), COAL, .24, 0, .015), slab((1.18, .5, .05), (.66, -1.45 - 1.62, .25), COAL, .24, 0, .015)]
    parts[3].location.y = -2.05; parts[4].location.y = parts[5].location.y = -2.82
    place = Matrix.Translation((-1.15, .1, 1.75)) @ Matrix.Rotation(.16, 4, "Z") @ Matrix.Rotation(-.1, 4, "Y") @ Matrix.Rotation(.06, 4, "X")
    bpy.context.view_layer.update()
    for o in parts: o.matrix_world = place @ o.matrix_world
    parcel(q, 6.1); parcel(q, 9.4)
    studio((0, 0, .5), 9); view((1.4, -11.0, 11.4), (.7, -.1, .9), 60, wide=.92)

def end():
    """The rail comes in from the left and ends in its red tip."""
    q = Path([(-26, 3.0, 1.2, 0, 1.6), (-14, 2.2, .9, 6, 1.6), (-7.5, .2, .8, -4, 1.6), (-2.6, -.3, 1.1, 0, 1.6), (1.6, .5, 1.2, 8, 1.6), (5.2, .1, .8, 0, 1.6)])
    rail(q, tip=True); parcel(q, q.length - 9.4)
    studio((-2, 0, .6), 11); view((-1.2, -13.2, 10.2), (-1.4, .3, .8), wide=1.1)

def vee():
    q = Path([(-3.1, .15, 4.6, 0, 1.5), (-2.2, .1, 3.0, 0, 1.5), (-1.1, 0, 1.25, 0, 1.5), (0, -.05, .62, 0, 1.5), (1.1, 0, 1.25, 0, 1.5), (2.2, .1, 3.0, 0, 1.5), (3.1, .15, 4.6, 0, 1.5)], .03, (0, -1, .3)); rail(q); parcel(q, 3.0)
    studio((0, 0, 2.0), 9); view((1.2, -12.6, 5.6), (0, 0, 2.35), 62)

def cross():
    """Two directions, one over the other: many small payments in, a few larger ones out."""
    a = through((-8.6, -2.3, .42, 0, 1.4), (-4.4, -1.3, .42, 0, 1.4), (0, 0, .42, 0, 1.4), (4.4, 1.3, .42, 0, 1.4), (8.6, 2.3, .42, 0, 1.4)); rail(a)
    for f in (-8.6, -6.4, -4.2, 3.9, 6.1, 8.3): parcel(a, a.knots[3] + f, None, .7)
    b = through((8.6, -2.7, .6, 0, 1.4), (4.6, -1.6, 1.3, 0, 1.4), (0, 0, 2.5, 0, 1.4), (-4.6, 1.6, 1.3, 0, 1.4), (-8.6, 2.7, .6, 0, 1.4)); rail(b)
    parcel(b, b.knots[3] - .5); parcel(b, b.knots[3] + 6.6)
    studio((0, 0, .8), 10); view((1.2, -13.0, 10.0), (0, 0, 1.0), wide=1.34)

SCENES = {"cross": cross, "payins": payins, "payouts": payouts, "settlement": settlement, "unknown": unknown, "gates": gates, "braces": braces, "pair": pair, "signal": signal, "loop": loop, "link": link, "ask": ask, "digital": digital, "handset": handset, "vee": vee, "end": end, **{c: country(c) for c in ("ghana", "peru", "tanzania")}}
SCENES[SCENE]()
render()
