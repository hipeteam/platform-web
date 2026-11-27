"""
Build Bonkimals Base Chibi Master Template (`bonkimals_base_chibi.blend`) + pilot `bo` GLB.

Matches `platform-api/games/bonkimals/maps/rig_spec_12.json` contract:
  - 12 Tier-1 gameplay bones (`pelvis`..`shin_r` at 0..11) in soft chibi scale (~1.05m crown / ~1.18m ears, soles at Z=0)
  - 11 Tier-2 cosmetic spring & socket bones (`fx_ear_l/r`, `fx_tail_1/2`, `fx_belly`, `socket_*`)
  - Single smooth, watertight Sub-D plushie topology (~4,000 tris), non-overlapping UVs, 7 facial morphs
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = r"c:\laragon\www\platform-web\scripts\blender\sources"
BLEND_PATH = os.path.join(OUT_DIR, "bonkimals_base_chibi.blend")
RAW_GLB_PATH = os.path.join(OUT_DIR, "bo_chibi_lod0.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "bo_chibi_albedo.png")

# Canonical 12 Tier-1 bones (0..11) + 11 Tier-2 cosmetic/socket bones matching rig_spec_12.json
# Blender coordinates: +Z up, -Y forward, +X right. (glTF exports +Y up, +Z forward, +X right).
CANONICAL_CHIBI_BONES = [
    # Tier-1 (0..11) — aligned cleanly inside the relaxed A-pose chibi mesh centerline
    ("pelvis", None, (0.0, 0.0, 0.34), (0.0, 0.0, 0.44)),
    ("spine", "pelvis", (0.0, 0.0, 0.46), (0.0, 0.0, 0.56)),
    ("chest", "spine", (0.0, 0.0, 0.58), (0.0, 0.0, 0.70)),
    ("head", "chest", (0.0, 0.0, 0.72), (0.0, 0.0, 1.04)),
    ("upper_arm_l", "chest", (-0.17, 0.0, 0.60), (-0.30, -0.01, 0.50)),
    ("forearm_l", "upper_arm_l", (-0.30, -0.01, 0.50), (-0.42, -0.02, 0.41)),
    ("upper_arm_r", "chest", (0.17, 0.0, 0.60), (0.30, -0.01, 0.50)),
    ("forearm_r", "upper_arm_r", (0.30, -0.01, 0.50), (0.42, -0.02, 0.41)),
    ("thigh_l", "pelvis", (-0.125, 0.0, 0.27), (-0.125, -0.005, 0.14)),
    ("shin_l", "thigh_l", (-0.125, -0.005, 0.14), (-0.125, -0.015, 0.02)),
    ("thigh_r", "pelvis", (0.125, 0.0, 0.27), (0.125, -0.005, 0.14)),
    ("shin_r", "thigh_r", (0.125, -0.005, 0.14), (0.125, -0.015, 0.02)),
    # Tier-2 Cosmetic Spring Bones & Attachment Sockets (12..22)
    ("fx_ear_l", "head", (-0.14, -0.005, 0.99), (-0.19, -0.01, 1.17)),
    ("fx_ear_r", "head", (0.14, -0.005, 0.99), (0.19, -0.01, 1.17)),
    ("fx_tail_1", "pelvis", (0.0, 0.19, 0.30), (0.0, 0.25, 0.33)),
    ("fx_tail_2", "fx_tail_1", (0.0, 0.25, 0.33), (0.0, 0.30, 0.36)),
    ("fx_belly", "spine", (0.0, -0.18, 0.44), (0.0, -0.25, 0.44)),
    ("socket_head", "head", (0.0, 0.0, 1.04), (0.0, 0.0, 1.10)),
    ("socket_eyes", "head", (0.0, -0.22, 0.875), (0.0, -0.28, 0.875)),
    ("socket_neck", "chest", (0.0, -0.14, 0.69), (0.0, -0.20, 0.69)),
    ("socket_back", "chest", (0.0, 0.18, 0.56), (0.0, 0.24, 0.56)),
    ("socket_hand_l", "forearm_l", (-0.42, -0.02, 0.41), (-0.48, -0.02, 0.38)),
    ("socket_hand_r", "forearm_r", (0.42, -0.02, 0.41), (0.48, -0.02, 0.38)),
]


def clear_scene():
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for datablock in (
        bpy.data.meshes,
        bpy.data.metaballs,
        bpy.data.armatures,
        bpy.data.materials,
        bpy.data.images,
        bpy.data.lights,
        bpy.data.cameras,
    ):
        for item in list(datablock):
            datablock.remove(item, do_unlink=True)


def smoothstep(edge0, edge1, x):
    if edge1 == edge0:
        return 1.0 if x >= edge1 else 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def create_armature():
    arm_data = bpy.data.armatures.new("BonkimalsChibiArmatureData")
    arm_obj = bpy.data.objects.new("BonkimalsArmature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    edit_bones = arm_data.edit_bones
    bone_map = {}
    for name, parent_name, head, tail in CANONICAL_CHIBI_BONES:
        eb = edit_bones.new(name)
        eb.head = Vector(head)
        eb.tail = Vector(tail)
        if parent_name:
            eb.parent = bone_map[parent_name]
            eb.use_connect = False
        bone_map[name] = eb
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def make_quad_sphere(name, levels=3):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    obj = bpy.context.active_object
    obj.name = name
    sub = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    sub.levels = levels
    sub.render_levels = levels
    bpy.ops.object.modifier_apply(modifier=sub.name)
    for v in obj.data.vertices:
        if v.co.length > 1e-6:
            v.co = v.co.normalized()
    return obj


def build_chibi_body():
    """
    Single smooth, watertight Catmull-Clark Sub-D chibi body (torso + relaxed A-pose arms + stubby legs).
    Built in true target coordinates with exact bone alignment (no uncompensated Z shifts!).
    """
    mesh = bpy.data.meshes.new("chibi_skin_mesh")
    obj = bpy.data.objects.new("bo_mesh", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj

    # Skin nodes placed at EXACT world Z matching armature bones; feet sit squarely on Z=0.0
    nodes = {
        "pelvis": (0.0, 0.018, 0.29, 0.224, 0.222),
        "belly":  (0.0, -0.030, 0.42, 0.242, 0.245),
        "chest":  (0.0, -0.010, 0.56, 0.198, 0.188),
        "sh_top": (0.0, -0.006, 0.67, 0.148, 0.140),
        # Neck rises well inside head dome (z=0.86) with smooth rounded shoulders
        "neck":   (0.0, -0.005, 0.86, 0.105, 0.102),
        # Cozy relaxed A-pose arms (~30 deg down, zero shoulder pinch)
        "sh_r":   (0.175, -0.005, 0.580, 0.094, 0.090),
        "elb_r":  (0.295, -0.012, 0.495, 0.088, 0.084),
        "paw_r":  (0.405, -0.020, 0.408, 0.082, 0.078),
        "sh_l":   (-0.175, -0.005, 0.580, 0.094, 0.090),
        "elb_l":  (-0.295, -0.012, 0.495, 0.088, 0.084),
        "paw_l":  (-0.405, -0.020, 0.408, 0.082, 0.078),
        # Plump stubby legs with wide grounded bootie base ending cleanly at Z=0.0
        "hip_r":  (0.122, 0.005, 0.23, 0.114, 0.116),
        "ank_r":  (0.124, -0.024, 0.015, 0.114, 0.132),
        "hip_l":  (-0.122, 0.005, 0.23, 0.114, 0.116),
        "ank_l":  (-0.124, -0.024, 0.015, 0.114, 0.132),
    }

    edges = [
        ("pelvis", "belly"), ("belly", "chest"), ("chest", "sh_top"), ("sh_top", "neck"),
        ("chest", "sh_r"), ("sh_r", "elb_r"), ("elb_r", "paw_r"),
        ("chest", "sh_l"), ("sh_l", "elb_l"), ("elb_l", "paw_l"),
        ("pelvis", "hip_r"), ("hip_r", "ank_r"),
        ("pelvis", "hip_l"), ("hip_l", "ank_l"),
    ]

    bm = bmesh.new()
    vmap = {}
    for k, (x, y, z, _rx, _ry) in nodes.items():
        vmap[k] = bm.verts.new((x, y, z))
    bm.verts.ensure_lookup_table()
    for a, b in edges:
        bm.edges.new((vmap[a], vmap[b]))
    bm.to_mesh(mesh)
    bm.free()

    skin_mod = obj.modifiers.new(name="Skin", type="SKIN")
    skin_mod.use_smooth_shade = True
    skin_mod.branch_smoothing = 0.72

    node_list = list(nodes.values())
    for i, sv in enumerate(obj.data.skin_vertices[0].data):
        sv.radius = (node_list[i][3], node_list[i][4])
        if i == 0:
            sv.use_root = True

    sub_mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    sub_mod.levels = 2
    sub_mod.render_levels = 2

    bpy.ops.object.modifier_apply(modifier=skin_mod.name)
    bpy.ops.object.modifier_apply(modifier=sub_mod.name)

    sm = obj.modifiers.new(name="Smooth", type="SMOOTH")
    sm.factor = 0.55
    sm.iterations = 4
    bpy.ops.object.modifier_apply(modifier=sm.name)

    # Shift ONLY the bottom region (z < 0.20) smoothly so soles sit completely flat at Z = 0.000
    # without lifting chest/shoulders or creating thin carrot-tip heels.
    min_z = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        if z < 0.18:
            t_foot = max(0.0, min(1.0, (z - min_z) / max(1e-4, 0.18 - min_z)))
            z = t_foot * 0.18
            if z < 0.022:
                z = 0.0
        # Extend rounded bootie front pads (-Y) cleanly on feet near floor
        if z < 0.115 and abs(x) > 0.03:
            foot_w = 1.0 - smoothstep(0.04, 0.115, z)
            if y < 0.0:
                y -= 0.045 * foot_w * smoothstep(0.0, -0.095, y)
            if y < -0.095 and z < 0.075:
                toe_w = smoothstep(-0.095, -0.160, y)
                scallop = 0.5 + 0.5 * math.cos((abs(x) - 0.124) * 60.0)
                y -= 0.010 * toe_w * scallop
            x += math.copysign(0.012 * foot_w * smoothstep(0.04, 0.16, abs(x)), x)
        # Soft integrated 3-toe scallops on outer arm paw tips (angled A-pose tips around x=±0.44, z=0.38..0.46)
        if abs(x) > 0.42 and 0.34 < z < 0.48:
            paw_w = smoothstep(0.42, 0.48, abs(x))
            scallop = 0.5 + 0.5 * math.cos((y + 0.02) * 55.0)
            x += math.copysign(0.010 * paw_w * scallop, x)
        # Gentle plush tummy roundness
        if y < -0.05 and 0.24 < z < 0.56 and abs(x) < 0.22:
            belly_w = (1.0 - smoothstep(0.0, 0.22, abs(x))) * math.sin(smoothstep(0.24, 0.56, z) * math.pi)
            y -= 0.026 * belly_w
        v.co = Vector((x, y, z))

    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def build_chibi_head_ears_tail(body_obj):
    """
    Build generous, spherical-soft 1:1.15 chibi head dome, ray-casted plush chest fluff bib,
    concave soft ears (~1.18m tip), and snug round pom-pom tail.
    """
    head = make_quad_sphere("bo_head", levels=3)  # 384 quads = 768 tris
    for v in head.data.vertices:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        # Taller, rounder chibi dome (rx=0.252, ry=0.228, rz=0.212 — never squashed pancake!)
        rx, ry, rz = 0.252, 0.228, 0.212
        temple_full = 0.036 * math.exp(-((nz - 0.32) / 0.42) ** 2)
        cheek_full = 0.048 * math.exp(-((nz + 0.28) / 0.42) ** 2)
        curve = 1.0 + temple_full + cheek_full
        x = nx * rx * curve
        y = ny * ry
        z = nz * rz

        if nz > 0.68:
            z -= 0.008 * smoothstep(0.68, 1.0, nz)
        if nz < -0.74:
            z += 0.010 * smoothstep(-0.74, -1.0, nz)

        # Gentle Corgi cheek tufts on lower cheeks
        if abs(nx) > 0.70 and -0.50 < nz < 0.04 and -0.45 < ny < 0.20:
            ty = math.exp(-((ny + 0.06) / 0.30) ** 2)
            t1 = math.exp(-((nz + 0.30) / 0.12) ** 2) * 0.015
            t2 = math.exp(-((nz + 0.10) / 0.11) ** 2) * 0.011
            x += math.copysign((t1 + t2) * ty * smoothstep(0.70, 0.94, abs(nx)), nx)

        # Soft friendly marshmallow muzzle + `:3` smile cushions
        if ny < -0.15:
            fw = smoothstep(-0.15, -0.68, ny)
            mz_d = math.sqrt((nx / 0.62) ** 2 + ((nz + 0.30) / 0.46) ** 2)
            if mz_d < 1.0:
                pillow = (1.0 - mz_d * mz_d) ** 0.58
                y -= 0.086 * pillow * fw
                z += 0.010 * pillow * smoothstep(-0.46, -0.04, nz)

            lip_d = math.sqrt(((abs(nx) - 0.18) / 0.25) ** 2 + ((nz + 0.38) / 0.24) ** 2)
            if lip_d < 1.0:
                y -= 0.022 * ((1.0 - lip_d * lip_d) ** 1.3) * fw
            chin_d = math.sqrt((nx / 0.48) ** 2 + ((nz + 0.62) / 0.28) ** 2)
            if chin_d < 1.0:
                y -= 0.040 * ((1.0 - chin_d * chin_d) ** 1.1) * fw

            if abs(nx) < 0.42 and -0.68 < nz < -0.32:
                sm_nz = -0.50 + 0.036 * math.cos(min(math.pi, abs(nx) / 0.16 * math.pi)) + 0.10 * ((abs(nx) / 0.40) ** 2)
                d_sm = abs(nz - sm_nz)
                if d_sm < 0.10:
                    indent = math.cos((d_sm / 0.10) * math.pi * 0.5) ** 1.6
                    fade_x = max(0.0, 1.0 - (abs(nx) / 0.42) ** 2)
                    y += 0.015 * indent * fade_x * fw

            ed = math.sqrt(((abs(nx) - 0.37) / 0.20) ** 2 + ((nz - 0.05) / 0.20) ** 2)
            if ed < 1.0:
                y += 0.008 * ((1.0 - ed * ed) ** 1.5) * fw

        v.co = Vector((x, y - 0.006, z + 0.855))
    for p in head.data.polygons:
        p.use_smooth = True

    # Soft rounded Corgi ears with concave pink pocket (total height ~1.18m)
    ear_objs = []
    for side in (1.0, -1.0):
        ear = make_quad_sphere(f"bo_ear_{'r' if side > 0 else 'l'}", levels=2)
        for v in ear.data.vertices:
            nx, ny, nz = v.co.x, v.co.y, v.co.z
            t = (nz + 1.0) * 0.5
            taper_x = 1.14 - 0.48 * (t ** 1.25)
            taper_y = 1.08 - 0.28 * (t ** 1.20)
            x = nx * 0.108 * taper_x
            y = ny * 0.062 * taper_y
            z = (t * 2.0 - 0.30) * 0.124
            if ny < 0.0 and 0.12 < t < 0.86:
                r_in = math.sqrt((nx / 0.70) ** 2 + ((t - 0.48) / 0.36) ** 2)
                if r_in < 1.0:
                    y += 0.036 * ((1.0 - r_in * r_in) ** 1.35)
            v.co = Vector((x, y, z))
        ear.rotation_euler = (-0.05, side * 0.26, side * 0.18)
        ear.location = (side * 0.148, -0.006, 0.990)
        bpy.ops.object.select_all(action="DESELECT")
        ear.select_set(True)
        bpy.context.view_layer.objects.active = ear
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for p in ear.data.polygons:
            p.use_smooth = True
        ear_objs.append(ear)

    # Plump spherical pom-pom tail seated snugly against pelvis back (y=0.195, zero gap)
    tail = make_quad_sphere("bo_tail", levels=2)
    for v in tail.data.vertices:
        v.co = Vector((v.co.x * 0.078, v.co.y * 0.078 + 0.195, v.co.z * 0.076 + 0.315))
    for p in tail.data.polygons:
        p.use_smooth = True

    # Soft flush chest fluff collar ray-cast directly onto torso front (zero floating shelf!)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    bib = bpy.context.active_object
    bib.name = "bo_chest_bib"
    sub = bib.modifiers.new(name="Subsurf", type="SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    bpy.ops.object.modifier_apply(modifier=sub.name)
    for v in bib.data.vertices:
        if v.co.length > 1e-6:
            v.co = v.co.normalized()
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        lobe_u = abs(math.cos(nx * math.pi * 1.5)) ** 0.85
        scallop_drop = 0.028 * lobe_u * smoothstep(0.15, -1.0, nz)
        top_taper = 1.0 - 0.18 * smoothstep(0.25, 1.0, nz)
        x = nx * 0.142 * top_taper
        z = 0.625 + nz * 0.068 - scallop_drop

        hit, loc, _n, _i = body_obj.ray_cast(Vector((x, -1.0, z)), Vector((0.0, 1.0, 0.0)))
        if not hit:
            hit, loc, _n, _i = body_obj.ray_cast(Vector((x * 0.45, -1.0, z)), Vector((0.0, 1.0, 0.0)))
        base_y = loc.y if hit else -0.15
        overhang = 0.011 * (1.0 - smoothstep(0.20, 0.90, nz)) * (1.0 - 0.30 * abs(nx))
        if ny < 0.0:
            y = base_y - overhang * (0.40 + 0.60 * abs(ny))
        else:
            y = base_y + 0.016 * ny
        v.co = Vector((x, y, z))
    for p in bib.data.polygons:
        p.use_smooth = True

    return [head, tail, bib] + ear_objs


def rgb_from_hex(hex_str):
    h = hex_str.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    def to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (to_lin(r), to_lin(g), to_lin(b), 1.0)


def paint_chibi_albedo(plush_obj):
    """Unwrap UVs & paint warm, friendly pastel-apricot & cream short-pile fleece texture."""
    bpy.ops.object.select_all(action="DESELECT")
    plush_obj.select_set(True)
    bpy.context.view_layer.objects.active = plush_obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.014)
    bpy.ops.object.mode_set(mode="OBJECT")

    uv_layer = plush_obj.data.uv_layers.active
    if uv_layer:
        for loop in uv_layer.data:
            loop.uv.x = max(0.004, min(0.996, loop.uv.x))
            loop.uv.y = max(0.004, min(0.996, loop.uv.y))

    img_size = 512
    img = bpy.data.images.new("bo_chibi_albedo", width=img_size, height=img_size, alpha=False)
    mesh = plush_obj.data
    uv_data = mesh.uv_layers.active.data
    mesh.calc_loop_triangles()

    tan_col = (240 / 255.0, 168 / 255.0, 82 / 255.0)
    tan_dark = (218 / 255.0, 140 / 255.0, 58 / 255.0)
    cream_col = (248 / 255.0, 240 / 255.0, 228 / 255.0)
    pink_col = (242 / 255.0, 172 / 255.0, 186 / 255.0)
    blush_col = (246 / 255.0, 152 / 255.0, 152 / 255.0)

    def mix_col(c0, c1, a):
        return (c0[0] + (c1[0] - c0[0]) * a, c0[1] + (c1[1] - c0[1]) * a, c0[2] + (c1[2] - c0[2]) * a)

    def eval_color(x, y, z, ny):
        dorsal = smoothstep(-0.02, 0.18, y) * smoothstep(0.25, 0.78, z)
        col = mix_col(tan_col, tan_dark, dorsal * 0.11)

        # 1. Cream belly apron & scalloped chest bib up to chin (z=0.71)
        belly_d = math.sqrt((x / 0.165) ** 2 + ((z - 0.42) / 0.21) ** 2)
        if y < -0.02:
            belly_m = (1.0 - smoothstep(0.84, 1.00, belly_d)) * smoothstep(-0.02, -0.10, y)
            bib_m = (1.0 - smoothstep(0.115, 0.155, abs(x))) * smoothstep(0.54, 0.58, z) * (1.0 - smoothstep(0.70, 0.74, z)) * smoothstep(-0.08, -0.14, y)
            col = mix_col(col, cream_col, max(belly_m, bib_m))

        # 2. Broad soft-airbrushed cream muzzle & sweeping cheek mask
        cheek_lift = 0.042 * smoothstep(0.08, 0.22, abs(x))
        muzzle_d = math.sqrt((x / 0.252) ** 2 + ((z - (0.785 + cheek_lift)) / 0.082) ** 2)
        if y < 0.04:
            muzzle_m = (1.0 - smoothstep(0.82, 1.00, muzzle_d)) * smoothstep(0.04, -0.06, y)
            col = mix_col(col, cream_col, muzzle_m)

        # 2b. Gentle airbrushed rosy cheek warmth under eyes
        if y < -0.08 and 0.78 < z < 0.88:
            blush_d = math.sqrt(((abs(x) - 0.138) / 0.055) ** 2 + ((z - 0.830) / 0.036) ** 2)
            blush_m = (1.0 - smoothstep(0.10, 1.0, blush_d)) * smoothstep(-0.08, -0.15, y)
            col = mix_col(col, blush_col, blush_m * 0.42)

        # 3. Wide soft-domed Corgi forehead blaze
        if -0.34 < y < -0.06 and 0.80 < z < 1.05:
            blaze_d = math.sqrt((x / 0.056) ** 2 + ((z - 0.900) / 0.145) ** 2)
            blaze_m = (1.0 - smoothstep(0.70, 1.00, blaze_d)) * smoothstep(0.79, 0.83, z)
            col = mix_col(col, cream_col, blaze_m)

        # 4. Cream arm mitten socks (angled cleanly perpendicular to relaxed A-pose forearm!)
        arm_proj = (abs(x) - 0.165) * 0.76 + (0.600 - z) * 0.65
        arm_sock_m = smoothstep(0.16, 0.19, arm_proj) * smoothstep(0.26, 0.30, abs(x)) * (1.0 - smoothstep(0.53, 0.58, z))
        col = mix_col(col, cream_col, arm_sock_m)

        # 4b. Pink paw pads on palm underside of relaxed A-pose hand tips
        if abs(x) > 0.36 and z < 0.44 and y < 0.04:
            pad_d = math.sqrt(((abs(x) - 0.415) / 0.038) ** 2 + ((y + 0.02) / 0.038) ** 2)
            pad_m = (1.0 - smoothstep(0.65, 1.0, pad_d)) * (1.0 - smoothstep(0.39, 0.43, z))
            col = mix_col(col, pink_col, pad_m * 0.9)

        # 5. Crisp level cream bootie socks cleanly visible up ankles
        leg_sock_m = 1.0 - smoothstep(0.100, 0.118, z)
        col = mix_col(col, cream_col, leg_sock_m)

        # 6. Soft rose-pink inner ear concave pocket
        if y < 0.02 and ny < -0.18 and 1.00 < z < 1.19 and 0.09 < abs(x) < 0.25:
            ax = abs(x) - 0.148
            az = z - 1.005
            lx = ax * math.cos(0.26) - az * math.sin(0.26)
            lz = ax * math.sin(0.26) + az * math.cos(0.26)
            if 0.01 < lz < 0.16:
                t_e = (lz - 0.01) / 0.15
                max_w = 0.058 * (1.12 - 0.42 * t_e)
                in_ear_m = (1.0 - smoothstep(max_w * 0.60, max_w * 0.88, abs(lx))) * smoothstep(0.01, 0.035, lz) * (1.0 - smoothstep(0.135, 0.16, lz))
                col = mix_col(col, pink_col, in_ear_m)

        # 7. Subtle friendly ambient occlusion in folds only
        neck_ao = (1.0 - smoothstep(0.0, 0.038, abs(z - 0.690))) * smoothstep(-0.02, -0.16, y) * (1.0 - smoothstep(0.11, 0.18, abs(x)))
        groin_ao = (1.0 - smoothstep(0.0, 0.050, abs(x))) * (1.0 - smoothstep(0.0, 0.042, abs(z - 0.16)))
        smile_ao = 0.0
        if y < -0.20 and 0.72 < z < 0.785 and abs(x) < 0.10:
            sm_z = 0.750 + 0.008 * math.cos(min(math.pi, abs(x) / 0.035 * math.pi)) + 0.020 * ((abs(x) / 0.095) ** 2)
            d_sm = abs(z - sm_z)
            if d_sm < 0.012:
                smile_ao = (1.0 - smoothstep(0.0, 0.012, d_sm)) * max(0.0, 1.0 - (abs(x) / 0.10) ** 2) * 0.24
        ao = min(0.22, neck_ao * 0.10 + groin_ao * 0.09 + smile_ao)
        col = (col[0] * (1.0 - ao), col[1] * (1.0 - ao), col[2] * (1.0 - ao))

        h = math.sin(x * 147.3 + y * 319.1 + z * 91.7) * 43758.5453
        felt = ((h - math.floor(h)) - 0.5) * 0.016
        return (
            max(0.0, min(1.0, col[0] + felt)),
            max(0.0, min(1.0, col[1] + felt)),
            max(0.0, min(1.0, col[2] + felt)),
        )

    pixels = [0.0] * (img_size * img_size * 4)
    for i in range(0, len(pixels), 4):
        pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3] = tan_col[0], tan_col[1], tan_col[2], 1.0

    for tri in mesh.loop_triangles:
        uvs = [uv_data[li].uv for li in tri.loops]
        cos = [mesh.vertices[mesh.loops[li].vertex_index].co for li in tri.loops]
        nors = [mesh.vertices[mesh.loops[li].vertex_index].normal for li in tri.loops]
        u0, v0 = uvs[0].x * img_size, uvs[0].y * img_size
        u1, v1 = uvs[1].x * img_size, uvs[1].y * img_size
        u2, v2 = uvs[2].x * img_size, uvs[2].y * img_size
        denom = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2)
        if abs(denom) < 1e-8:
            continue
        min_px = max(0, int(math.floor(min(u0, u1, u2))) - 1)
        max_px = min(img_size - 1, int(math.ceil(max(u0, u1, u2))) + 1)
        min_py = max(0, int(math.floor(min(v0, v1, v2))) - 1)
        max_py = min(img_size - 1, int(math.ceil(max(v0, v1, v2))) + 1)
        for py in range(min_py, max_py + 1):
            cy = py + 0.5
            for px in range(min_px, max_px + 1):
                cx = px + 0.5
                w0 = ((v1 - v2) * (cx - u2) + (u2 - u1) * (cy - v2)) / denom
                w1 = ((v2 - v0) * (cx - u2) + (u0 - u2) * (cy - v2)) / denom
                w2 = 1.0 - w0 - w1
                if w0 >= -0.06 and w1 >= -0.06 and w2 >= -0.06:
                    cw0, cw1, cw2 = max(0.0, w0), max(0.0, w1), max(0.0, w2)
                    s = cw0 + cw1 + cw2
                    if s > 0:
                        cw0 /= s
                        cw1 /= s
                        cw2 /= s
                    px_co = cos[0] * cw0 + cos[1] * cw1 + cos[2] * cw2
                    px_no = nors[0] * cw0 + nors[1] * cw1 + nors[2] * cw2
                    r, g, b = eval_color(px_co.x, px_co.y, px_co.z, px_no.y)
                    idx = (py * img_size + px) * 4
                    pixels[idx], pixels[idx + 1], pixels[idx + 2], pixels[idx + 3] = r, g, b, 1.0

    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(pixels)
    img.filepath_raw = ALBEDO_PATH
    img.file_format = "PNG"
    img.save()

    plush_mat = bpy.data.materials.new("ChibiPlushMat")
    plush_mat.use_nodes = True
    p_nodes = plush_mat.node_tree.nodes
    p_links = plush_mat.node_tree.links
    p_nodes.clear()
    p_out = p_nodes.new("ShaderNodeOutputMaterial")
    p_bsdf = p_nodes.new("ShaderNodeBsdfPrincipled")
    p_bsdf.inputs["Roughness"].default_value = 0.88
    if "Specular IOR Level" in p_bsdf.inputs:
        p_bsdf.inputs["Specular IOR Level"].default_value = 0.08
    if "Sheen Weight" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Weight"].default_value = 0.28
    if "Sheen Roughness" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Roughness"].default_value = 0.60
    if "Sheen Tint" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Tint"].default_value = (1.0, 0.94, 0.84, 1.0)
    p_tex = p_nodes.new("ShaderNodeTexImage")
    p_tex.image = img
    p_links.new(p_tex.outputs["Color"], p_bsdf.inputs["Base Color"])
    p_links.new(p_bsdf.outputs["BSDF"], p_out.inputs["Surface"])
    plush_obj.data.materials.clear()
    plush_obj.data.materials.append(plush_mat)


def add_chibi_face_features(body_obj):
    eye_mat = bpy.data.materials.new("ChibiEyeMat")
    eye_mat.use_nodes = True
    e_bsdf = next(n for n in eye_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    e_bsdf.inputs["Base Color"].default_value = rgb_from_hex("#120F0E")
    e_bsdf.inputs["Roughness"].default_value = 0.05
    if "Coat Weight" in e_bsdf.inputs:
        e_bsdf.inputs["Coat Weight"].default_value = 1.0
    if "Coat Roughness" in e_bsdf.inputs:
        e_bsdf.inputs["Coat Roughness"].default_value = 0.02

    nose_mat = bpy.data.materials.new("ChibiNoseMat")
    nose_mat.use_nodes = True
    n_bsdf = next(n for n in nose_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    n_bsdf.inputs["Base Color"].default_value = rgb_from_hex("#46281B")
    n_bsdf.inputs["Roughness"].default_value = 0.20

    def min_ray_y(cx, cz, radius, fallback_y):
        best_y = None
        for dx in (-radius, 0.0, radius):
            for dz in (-radius, 0.0, radius):
                hit, loc, _norm, _idx = body_obj.ray_cast(Vector((cx + dx, -1.0, cz + dz)), Vector((0.0, 1.0, 0.0)))
                if hit and (best_y is None or loc.y < best_y):
                    best_y = loc.y
        return best_y if best_y is not None else fallback_y

    parts = []
    # Cozy warm glossy button eyes nestled softly inside cheeks (never bug-eyed!)
    for side in (1.0, -1.0):
        ex = side * 0.094
        ez = 0.878
        ey = min_ray_y(ex, ez, 0.018, -0.215) + 0.017
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=1.0, location=(ex, ey, ez))
        eye = bpy.context.active_object
        eye.scale = (0.036, 0.025, 0.041)
        eye.rotation_euler = (0.0, 0.0, side * -0.12)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        eye.data.materials.append(eye_mat)
        for p in eye.data.polygons:
            p.use_smooth = True
        parts.append(eye)

    # Soft rounded-triangle plush nose seated naturally on snout tip
    nz = 0.812
    ny = min_ray_y(0.0, nz, 0.020, -0.272) + 0.008
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=1.0, location=(0.0, 0.0, 0.0))
    nose = bpy.context.active_object
    for v in nose.data.vertices:
        taper = 1.0 + 0.16 * v.co.z
        v.co = Vector((v.co.x * 0.045 * taper, v.co.y * 0.027 + ny, v.co.z * 0.031 + nz))
    nose.data.materials.append(nose_mat)
    for p in nose.data.polygons:
        p.use_smooth = True
    parts.append(nose)

    for part in parts:
        if not part.data.uv_layers:
            part.data.uv_layers.new(name="UVMap")
        for loop in part.data.uv_layers.active.data:
            loop.uv = (0.5, 0.5)

    bpy.ops.object.select_all(action="DESELECT")
    body_obj.select_set(True)
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()
    return body_obj


def add_chibi_shape_keys(mesh_obj):
    mesh_obj.shape_key_add(name="Basis", from_mix=False)
    basis = mesh_obj.data.shape_keys.key_blocks["Basis"].data

    def make_key(name, fn):
        sk = mesh_obj.shape_key_add(name=name, from_mix=False)
        sk.value = 0.0
        for i, v in enumerate(basis):
            sk.data[i].co = fn(v.co.copy())

    def is_eye(co):
        return co.y < -0.17 and 0.83 < co.z < 0.93 and 0.04 < abs(co.x) < 0.15

    def is_muzzle(co):
        return co.y < -0.16 and 0.71 < co.z < 0.80 and abs(co.x) < 0.13

    make_key("blink", lambda co: Vector((co.x, co.y, 0.878 + (co.z - 0.878) * 0.15)) if is_eye(co) else co)
    make_key("eyes_x", lambda co: Vector((co.x * 0.92, co.y, 0.878 + (co.z - 0.878) * 0.45)) if is_eye(co) else co)
    make_key("eyes_happy", lambda co: Vector((co.x, co.y, co.z + 0.014 if co.z > 0.878 else co.z + 0.022)) if is_eye(co) else co)
    make_key("mouth_open", lambda co: Vector((co.x * 0.94, co.y + 0.010, co.z - 0.022)) if is_muzzle(co) else co)
    make_key("mouth_ouch", lambda co: Vector((co.x * 0.78, co.y + 0.012, co.z - 0.010)) if is_muzzle(co) else co)
    make_key("squash", lambda co: Vector((co.x * 1.10, co.y * 1.10, co.z * 0.86)))
    make_key("stretch", lambda co: Vector((co.x * 0.91, co.y * 0.91, co.z * 1.14)))
    mesh_obj.active_shape_key_index = 0


def bind_chibi_weights(mesh_obj, arm_obj):
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.parent_set(type="ARMATURE_NAME")

    vgroups = {b[0]: mesh_obj.vertex_groups[b[0]] for b in CANONICAL_CHIBI_BONES}
    arm_l_segs = [("upper_arm_l", Vector((-0.17, 0.0, 0.60)), Vector((-0.30, -0.01, 0.50))),
                  ("forearm_l", Vector((-0.30, -0.01, 0.50)), Vector((-0.42, -0.02, 0.41)))]
    arm_r_segs = [("upper_arm_r", Vector((0.17, 0.0, 0.60)), Vector((0.30, -0.01, 0.50))),
                  ("forearm_r", Vector((0.30, -0.01, 0.50)), Vector((0.42, -0.02, 0.41)))]
    leg_l_segs = [("thigh_l", Vector((-0.125, 0.0, 0.27)), Vector((-0.125, -0.005, 0.14))),
                  ("shin_l", Vector((-0.125, -0.005, 0.14)), Vector((-0.125, -0.015, 0.02)))]
    leg_r_segs = [("thigh_r", Vector((0.125, 0.0, 0.27)), Vector((0.125, -0.005, 0.14))),
                  ("shin_r", Vector((0.125, -0.005, 0.14)), Vector((0.125, -0.015, 0.02)))]

    def pt_seg_dist(p, a, b):
        ab = b - a
        l2 = ab.length_squared
        if l2 < 1e-8:
            return (p - a).length
        t = max(0.0, min(1.0, (p - a).dot(ab) / l2))
        return (p - (a + ab * t)).length

    def add_norm(v_idx, weights_dict):
        total = sum(v for v in weights_dict.values() if v > 1e-5)
        if total <= 1e-6:
            vgroups["pelvis"].add([v_idx], 1.0, "REPLACE")
            return
        for bn, w in weights_dict.items():
            if w > 1e-5:
                vgroups[bn].add([v_idx], w / total, "REPLACE")

    def torso_weights(z):
        w_pelvis = 1.0 - smoothstep(0.32, 0.48, z)
        w_spine = smoothstep(0.32, 0.48, z) * (1.0 - smoothstep(0.50, 0.64, z))
        w_chest = smoothstep(0.50, 0.64, z)
        return {"pelvis": w_pelvis, "spine": w_spine, "chest": w_chest}

    for v in mesh_obj.data.vertices:
        p = v.co
        # 1. Head + Ears (keep chin & muzzle 100% rigid to `head` above z=0.715!)
        if p.z > 0.715:
            if p.z > 0.995 and abs(p.x) > 0.085:
                bname = "fx_ear_r" if p.x > 0 else "fx_ear_l"
                w_ear = smoothstep(0.995, 1.065, p.z)
                add_norm(v.index, {bname: w_ear, "head": 1.0 - w_ear})
            else:
                add_norm(v.index, {"head": 1.0})
            continue

        # 2. Neck transition band (0.685..0.715) blending head <-> chest smoothly
        if p.z > 0.685 and abs(p.x) < 0.16:
            w_head = smoothstep(0.685, 0.715, p.z)
            add_norm(v.index, {"head": w_head, "chest": 1.0 - w_head})
            continue

        # 3. Pom-pom tail on lower back
        if p.y > 0.140 and 0.22 < p.z < 0.42 and abs(p.x) < 0.095:
            w_tail = smoothstep(0.140, 0.185, p.y)
            add_norm(v.index, {
                "fx_tail_1": 0.65 * w_tail,
                "fx_tail_2": 0.35 * w_tail,
                "pelvis": 1.0 - w_tail,
            })
            continue

        # 4. Left / Right Arms (isolated strictly to arm capsule proximity so belly flanks below armpit never snag!)
        if abs(p.x) > 0.155 and 0.34 < p.z < 0.68:
            segs = arm_l_segs if p.x < 0 else arm_r_segs
            d0 = pt_seg_dist(p, segs[0][1], segs[0][2])
            d1 = pt_seg_dist(p, segs[1][1], segs[1][2])
            d_min = min(d0, d1)
            if d_min < 0.135:
                arm_blend = smoothstep(0.155, 0.225, abs(p.x)) * (1.0 - smoothstep(0.095, 0.135, d_min))
                inv0 = 1.0 / ((d0 + 0.035) ** 3.5)
                inv1 = 1.0 / ((d1 + 0.035) ** 3.5)
                s_arm = inv0 + inv1
                tw = torso_weights(p.z)
                out = {
                    segs[0][0]: arm_blend * (inv0 / s_arm),
                    segs[1][0]: arm_blend * (inv1 / s_arm),
                }
                for k, val in tw.items():
                    out[k] = out.get(k, 0.0) + (1.0 - arm_blend) * val
                add_norm(v.index, out)
                continue

        # 5. Left / Right Legs (isolated cleanly below hip z < 0.28)
        if p.z < 0.285 and abs(p.x) > 0.025:
            leg_blend = 1.0 - smoothstep(0.195, 0.285, p.z)
            segs = leg_l_segs if p.x < 0 else leg_r_segs
            d0 = pt_seg_dist(p, segs[0][1], segs[0][2])
            d1 = pt_seg_dist(p, segs[1][1], segs[1][2])
            inv0 = 1.0 / ((d0 + 0.035) ** 3.5)
            inv1 = 1.0 / ((d1 + 0.035) ** 3.5)
            s_leg = inv0 + inv1
            add_norm(v.index, {
                segs[0][0]: leg_blend * (inv0 / s_leg),
                segs[1][0]: leg_blend * (inv1 / s_leg),
                "pelvis": 1.0 - leg_blend,
            })
            continue

        # 6. Torso core (pelvis -> spine -> chest)
        add_norm(v.index, torso_weights(p.z))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    clear_scene()
    arm_obj = create_armature()

    body_obj = build_chibi_body()
    extra_parts = build_chibi_head_ears_tail(body_obj)

    bpy.ops.object.select_all(action="DESELECT")
    body_obj.select_set(True)
    for ep in extra_parts:
        ep.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()
    chibi_mesh = bpy.context.active_object
    chibi_mesh.name = "bo_mesh"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    paint_chibi_albedo(chibi_mesh)
    add_chibi_face_features(chibi_mesh)
    add_chibi_shape_keys(chibi_mesh)
    bind_chibi_weights(chibi_mesh, arm_obj)

    tri_count = sum(max(0, len(p.vertices) - 2) for p in chibi_mesh.data.polygons)
    z_min = min(v.co.z for v in chibi_mesh.data.vertices)
    z_max = max(v.co.z for v in chibi_mesh.data.vertices)
    print(f"[bonkimals_base_chibi] tris={tri_count} z=[{z_min:.4f}, {z_max:.4f}] bones={len(arm_obj.data.bones)} keys={len(chibi_mesh.data.shape_keys.key_blocks)}")

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    bpy.ops.export_scene.gltf(
        filepath=RAW_GLB_PATH,
        export_format="GLB",
        use_selection=False,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_morph=True,
        export_animations=False,
    )
    print(f"[bonkimals_base_chibi] Saved {BLEND_PATH} & exported {RAW_GLB_PATH}")


if __name__ == "__main__":
    main()
