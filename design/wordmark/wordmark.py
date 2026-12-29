"""The VolumeRail wordmark as an object, rendered with Blender's Cycles.

  blender -b -P design/wordmark/wordmark.py -- <out.png> [width] [samples]

The letters are the curves in letters.json: the approved picture, redrawn with
straight stems and even bows. `wordmark.mjs` makes the files of the site from
the result; the version for light ground is flat and comes from the same curves.
"""
import bpy, json, math, os, sys
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT = ARGS[0]
WIDTH = int(ARGS[1]) if len(ARGS) > 1 else 2400
SAMPLES = int(ARGS[2]) if len(ARGS) > 2 else 64
DATA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "letters.json")))
UNIT = 100.0
W, H = DATA["width"] / UNIT, DATA["height"] / UNIT
EDGE = .03  # a hair of air, so that no soft edge is cut

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def material(name, base, metal, rough, **more):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes["Principled BSDF"]
    n.inputs["Base Color"].default_value = (*base, 1); n.inputs["Metallic"].default_value = metal; n.inputs["Roughness"].default_value = rough
    for key, value in more.items(): n.inputs[key.replace("_", " ")].default_value = value
    return m, n

def bow(m, node, pull, brush=0.0):
    """Faces are flat; their light is that of a surface bent once from top to bottom, with the
    fine horizontal lines of brushed steel."""
    t = m.node_tree; new, link = t.nodes.new, t.links.new
    geo = new("ShaderNodeNewGeometry"); at = new("ShaderNodeSeparateXYZ"); link(geo.outputs["Position"], at.inputs[0])
    front = new("ShaderNodeSeparateXYZ"); link(geo.outputs["Normal"], front.inputs[0])
    lean = new("ShaderNodeMath"); lean.operation = "MULTIPLY"; lean.inputs[1].default_value = pull / H; link(at.outputs["Y"], lean.inputs[0])
    only = new("ShaderNodeMath"); only.operation = "MULTIPLY"; link(lean.outputs[0], only.inputs[0]); link(front.outputs["Z"], only.inputs[1])
    side = new("ShaderNodeMath"); side.operation = "MULTIPLY"; side.inputs[1].default_value = .10 / W; link(at.outputs["X"], side.inputs[0])
    add = new("ShaderNodeCombineXYZ"); link(side.outputs[0], add.inputs[0]); link(only.outputs[0], add.inputs[1])
    total = new("ShaderNodeVectorMath"); total.operation = "ADD"; link(geo.outputs["Normal"], total.inputs[0]); link(add.outputs[0], total.inputs[1])
    unit = new("ShaderNodeVectorMath"); unit.operation = "NORMALIZE"; link(total.outputs[0], unit.inputs[0])
    out = unit.outputs[0]
    if brush:
        wide = new("ShaderNodeVectorMath"); wide.operation = "MULTIPLY"; wide.inputs[1].default_value = (.55, 34, 1); link(geo.outputs["Position"], wide.inputs[0])
        noise = new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 1.0; noise.inputs["Detail"].default_value = 3; link(wide.outputs[0], noise.inputs["Vector"])
        bump = new("ShaderNodeBump"); bump.inputs["Strength"].default_value = brush; bump.inputs["Distance"].default_value = .02
        link(noise.outputs["Fac"], bump.inputs["Height"]); link(out, bump.inputs["Normal"]); out = bump.outputs["Normal"]
    link(out, node.inputs["Normal"])

STEEL, steel = material("steel", (.80, .82, .835), 1, .27)
bow(STEEL, steel, .66, .05)
LIME, lime = material("lime", (.545, .93, 0), 0, .5, Specular_IOR_Level=.14, Coat_Weight=.10, Coat_Roughness=.08, Emission_Color=(.60, 1, 0, 1), Emission_Strength=.12)
bow(LIME, lime, .3)
RED, red = material("red", (1, .012, .006), 0, .36, Specular_IOR_Level=.3, Coat_Weight=.12, Coat_Roughness=.1, Emission_Color=(1, .012, .006, 1), Emission_Strength=.3)
bow(RED, red, .3)

def shape(contours, mat, depth, bevel, lift=0.0, below=None):
    c = bpy.data.curves.new("letter", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"
    c.resolution_u = 32; c.extrude = depth; c.bevel_depth = bevel; c.bevel_resolution = 8; c.offset = -bevel
    for contour in contours:
        points = []  # [co, handle left, handle right]
        for s in contour:
            if s[0] == "C":
                points[-1][2] = s[1:3]; points.append([s[5:7], s[3:5], None])
            else: points.append([s[1:3], None, None])
        if math.dist(points[0][0], points[-1][0]) < .02: points[0][1] = points[-1][1]; points.pop()
        sp = c.splines.new("BEZIER"); sp.bezier_points.add(len(points) - 1); sp.use_cyclic_u = True
        for i, (b, (co, left, right)) in enumerate(zip(sp.bezier_points, points)):
            before, after = points[i - 1][0], points[(i + 1) % len(points)][0]
            v = lambda q: Vector((q[0] / UNIT - W / 2, H / 2 - q[1] / UNIT, 0))
            b.handle_left_type = b.handle_right_type = "FREE"; b.co = v(co)
            b.handle_left = v(left) if left else v(co).lerp(v(before), 1 / 3)
            b.handle_right = v(right) if right else v(co).lerp(v(after), 1 / 3)
    o = bpy.data.objects.new("letter", c); scene.collection.objects.link(o); c.materials.append(mat); o.location.z = lift
    return o

def split(o, y, upper, lower):
    """One letter in two colours, cut clean at the height `y`."""
    bpy.context.view_layer.update(); mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    import bmesh
    b = bmesh.new(); b.from_mesh(mesh); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, y, 0), plane_no=(0, 1, 0), dist=1e-5)
    mesh.materials.clear(); mesh.materials.append(upper); mesh.materials.append(lower)
    for f in b.faces: f.material_index = 0 if f.calc_center_median().y > y else 1
    b.to_mesh(mesh); b.free()
    n = bpy.data.objects.new(o.name, mesh); n.location = o.location; scene.collection.objects.link(n); bpy.data.objects.remove(o)
    return n

for name, contours in DATA["shapes"].items():
    o = shape(contours, LIME if name == "V" else STEEL, .13, .058, .05 if name == "V" else 0)
    if name == "R": split(o, H / 2 - DATA["red"] / UNIT, STEEL, RED)

def lamp(at, size, power, target=(0, 0, 0), colour=(1, 1, 1)):
    d = bpy.data.lights.new("lamp", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y = size; d.energy = power; d.color = colour
    o = bpy.data.objects.new("lamp", d); scene.collection.objects.link(o); o.location = at
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector(at) - Vector(target)).to_track_quat("Z", "Y")

lamp((-3.5, 10.5, 9.5), (30, 9), 1560, colour=(1, .985, .96))
lamp((0, 4.4, 17), (34, 7), 620)
lamp((15, -1.5, 6), (4, 12), 420, colour=(.93, .98, 1))
lamp((-15, 1, 5), (3, 10), 420)
world = bpy.data.worlds.new("sky"); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.9, .95, 1, 1); bg.inputs[1].default_value = .32

eye = bpy.data.cameras.new("eye"); eye.type = "ORTHO"; eye.ortho_scale = W + EDGE
o = bpy.data.objects.new("eye", eye); scene.collection.objects.link(o); o.location = (0, 0, 20); scene.camera = o
r = scene.render; r.resolution_x = WIDTH; r.resolution_y = round(WIDTH * (H + EDGE) / (W + EDGE)); r.resolution_percentage = 100
r.engine = "CYCLES"; cy = scene.cycles
prefs = bpy.context.preferences.addons["cycles"].preferences; prefs.compute_device_type = "METAL"; prefs.get_devices()
for d in prefs.devices: d.use = d.type != "CPU"
cy.device = "GPU"; cy.samples = SAMPLES; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.max_bounces = 5
r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"
r.filepath = OUT; bpy.ops.render.render(write_still=True)
