"""
Build Bonkimals Base Chibi Master Template (`bonkimals_base_chibi.blend`) + pilot `bo` GLB (V3).

Party Animals-grade Organic Plushie Sculpt:
  - Fine Voxel Remesh (`voxel_size = 0.0085`) + controlled 3-pass Smooth preserves crisp sculpted
    details: tucked chibi neck, distinct 3-tuft V-scalloped chest fluff collar, clearly readable
    3-finger rounded plush paws, forward flat-sole bootie feet with 3 soft toe scallops.
  - Expressive Party Animals face: larger lower-set glossy button eyes with soft eyelid cushion
    & starry dual catchlights, upturned playful `:3` smile, puffy cheek tufts, warm honey-gold
    short-pile plush fleece texture + micro-fuzz velvet shader.
  - Exact 12 Tier-1 + 11 Tier-2 canonical bones matching `rig_spec_12.json`.
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

OUT_DIR = r"c:\laragon\www\platform-web\scripts\blender\sources"
BLEND_PATH = os.path.join(OUT_DIR, "bonkimals_base_chibi.blend")
RAW_GLB_PATH = os.path.join(OUT_DIR, "bo_chibi_lod0.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "bo_chibi_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "bo_chibi_normal.png")

# Canonical 12 Tier-1 bones (0..11) + 11 Tier-2 cosmetic/socket bones matching rig_spec_12.json
CANONICAL_CHIBI_BONES = [
    # Tier-1 (0..11)
    ("pelvis", None, (0.0, 0.0, 0.34), (0.0, 0.0, 0.44)),
    ("spine", "pelvis", (0.0, 0.0, 0.45), (0.0, 0.0, 0.55)),
    ("chest", "spine", (0.0, 0.0, 0.56), (0.0, 0.0, 0.68)),
    ("head", "chest", (0.0, -0.01, 0.69), (0.0, -0.01, 1.03)),
    ("upper_arm_l", "chest", (-0.175, -0.005, 0.595), (-0.305, -0.012, 0.490)),
    ("forearm_l", "upper_arm_l", (-0.305, -0.012, 0.490), (-0.430, -0.024, 0.390)),
    ("upper_arm_r", "chest", (0.175, -0.005, 0.595), (0.305, -0.012, 0.490)),
    ("forearm_r", "upper_arm_r", (0.305, -0.012, 0.490), (0.430, -0.024, 0.390)),
    ("thigh_l", "pelvis", (-0.125, 0.0, 0.27), (-0.125, -0.008, 0.14)),
    ("shin_l", "thigh_l", (-0.125, -0.008, 0.14), (-0.125, -0.025, 0.02)),
    ("thigh_r", "pelvis", (0.125, 0.0, 0.27), (0.125, -0.008, 0.14)),
    ("shin_r", "thigh_r", (0.125, -0.008, 0.14), (0.125, -0.025, 0.02)),
    # Tier-2 Cosmetic Spring Bones & Attachment Sockets (12..22)
    ("fx_ear_l", "head", (-0.155, -0.005, 0.99), (-0.215, -0.01, 1.17)),
    ("fx_ear_r", "head", (0.155, -0.005, 0.99), (0.215, -0.01, 1.17)),
    ("fx_tail_1", "pelvis", (0.0, 0.21, 0.31), (0.0, 0.28, 0.33)),
    ("fx_tail_2", "fx_tail_1", (0.0, 0.28, 0.33), (0.0, 0.33, 0.35)),
    ("fx_belly", "spine", (0.0, -0.19, 0.41), (0.0, -0.26, 0.41)),
    ("socket_head", "head", (0.0, -0.01, 1.03), (0.0, -0.01, 1.09)),
    ("socket_eyes", "head", (0.0, -0.23, 0.865), (0.0, -0.29, 0.865)),
    ("socket_neck", "chest", (0.0, -0.16, 0.67), (0.0, -0.22, 0.67)),
    ("socket_back", "chest", (0.0, 0.19, 0.56), (0.0, 0.25, 0.56)),
    ("socket_hand_l", "forearm_l", (-0.430, -0.024, 0.390), (-0.490, -0.028, 0.355)),
    ("socket_hand_r", "forearm_r", (0.430, -0.024, 0.390), (0.490, -0.028, 0.355)),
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


def add_ellipsoid(bm, center, radii, rot_deg=(0.0, 0.0, 0.0), subdivisions=3):
    ret = bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=1.0)
    verts = ret["verts"]
    rot_m = Euler(tuple(math.radians(a) for a in rot_deg), "XYZ").to_matrix().to_4x4()
    c_vec = Vector(center)
    rx, ry, rz = radii
    for v in verts:
        p = Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz))
        v.co = c_vec + (rot_m @ p)
    return verts


def add_teardrop_tuft(bm, center, radii, rot_deg=(0.0, 0.0, 0.0), subdivisions=3):
    """Add a soft downward-tapered teardrop fur tuft (for crisp scalloped Corgi chest fluff)."""
    ret = bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=1.0)
    verts = ret["verts"]
    rot_m = Euler(tuple(math.radians(a) for a in rot_deg), "XYZ").to_matrix().to_4x4()
    c_vec = Vector(center)
    rx, ry, rz = radii
    for v in verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        # Soft rounded top tapering into a cozy rounded point at bottom (nz = -1)
        taper = 0.55 + 0.45 * smoothstep(-1.0, 0.45, nz)
        p = Vector((nx * rx * taper, ny * ry * taper, nz * rz))
        v.co = c_vec + (rot_m @ p)
    return verts


def add_tapered_limb(bm, p0, p1, r0, r1, rings=6):
    a = Vector(p0)
    b = Vector(p1)
    axis = b - a
    length = axis.length
    if length < 1e-5:
        return
    z_dir = axis.normalized()
    up = Vector((0.0, 1.0, 0.0)) if abs(z_dir.y) < 0.9 else Vector((1.0, 0.0, 0.0))
    x_dir = up.cross(z_dir).normalized()
    y_dir = z_dir.cross(x_dir).normalized()

    steps = max(4, rings)
    for i in range(steps + 1):
        t = i / steps
        pos = a.lerp(b, t)
        r = r0 + (r1 - r0) * t
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        for v in ret["verts"]:
            local = x_dir * (v.co.x * r) + y_dir * (v.co.y * r) + z_dir * (v.co.z * r * 1.15)
            v.co = pos + local


def build_seamless_sculpted_plushie():
    """
    Build Party Animals-inspired soft plushie silhouette with fine Voxel Remesh (`0.0085m`)
    so the tucked neck, 3-tuft V-scalloped chest collar, 3 distinct rounded paw fingers,
    and expressive cheek/snout cushions remain crisp yet 100% seamless.
    """
    bm = bmesh.new()

    # =========================================================================
    # 1. PEAR-SHAPED PLUSH TORSO + TUCKED NECK + CRISP 3-TUFT CHEST COLLAR
    # =========================================================================
    # Plump pear belly & cozy round rump
    add_ellipsoid(bm, (0.0, -0.025, 0.365), (0.238, 0.236, 0.198), subdivisions=3)
    add_ellipsoid(bm, (0.0, 0.058, 0.308), (0.212, 0.188, 0.148), subdivisions=3)
    add_ellipsoid(bm, (0.0, -0.020, 0.480), (0.208, 0.202, 0.150), subdivisions=3)
    # Soft tapered upper chest
    add_ellipsoid(bm, (0.0, -0.004, 0.594), (0.178, 0.162, 0.122), subdivisions=3)
    # Tucked, natural chibi neck (short & snug so head nestles cozily into the 3-tuft collar!)
    add_ellipsoid(bm, (0.0, 0.008, 0.688), (0.114, 0.106, 0.088), subdivisions=3)

    # CRISP V-SHAPED 3-TUFT CHEST FLUFF COLLAR
    # Tilted forward at the bottom (-16 deg X) so top tucks cleanly under chin/neck (zero goiter bump!)
    # and the 3 rounded teardrop scallops drape smoothly over the upper chest like bo-turnaround.png!
    add_teardrop_tuft(bm, (0.0, -0.156, 0.634), (0.068, 0.044, 0.094), rot_deg=(-16, 0, 0), subdivisions=3)
    for side in (-1.0, 1.0):
        add_teardrop_tuft(
            bm,
            (side * 0.074, -0.138, 0.656),
            (0.058, 0.042, 0.080),
            rot_deg=(-14, side * -12, side * 18),
            subdivisions=3,
        )
        add_teardrop_tuft(
            bm,
            (side * 0.116, -0.092, 0.678),
            (0.046, 0.040, 0.056),
            rot_deg=(-10, side * -18, side * 30),
            subdivisions=2,
        )

    # =========================================================================
    # 2. CHUBBY RELAXED NATURAL-CURVE PLUSH ARMS + PLUMP 3-FINGER TEDDY PAWS
    # =========================================================================
    for side in (-1.0, 1.0):
        # Soft plump shoulder slope
        add_ellipsoid(bm, (side * 0.172, -0.008, 0.586), (0.095, 0.090, 0.088), subdivisions=3)
        # Chubby plush upper & lower arm curving gently FORWARD like a living teddy-bear (not a stiff statue!)
        add_tapered_limb(
            bm,
            (side * 0.168, -0.008, 0.586),
            (side * 0.285, -0.032, 0.496),
            0.090,
            0.084,
            rings=6,
        )
        add_tapered_limb(
            bm,
            (side * 0.285, -0.032, 0.496),
            (side * 0.372, -0.056, 0.426),
            0.084,
            0.080,
            rings=6,
        )
        # Plump, wide, rounded teddy-bear palm cupped softly forward & downward
        add_ellipsoid(
            bm,
            (side * 0.388, -0.062, 0.412),
            (0.072, 0.078, 0.068),
            rot_deg=(8, side * 32, side * 12),
            subdivisions=3,
        )
        # 3 CLEARLY READABLE, CHUBBY, ROUNDED PLUSH FINGERS (fanned in Y+Z so visible in Front, Side & 3/4!)
        finger_specs = [
            # (dx_from_palm, dy_from_palm, dz_from_palm, rx, ry, rz, pitch_deg, yaw_deg)
            (0.024, -0.058, -0.018, 0.036, 0.034, 0.036, 12,  34),  # Front thumb-finger
            (0.046, -0.010, -0.042, 0.040, 0.035, 0.038,  0,   6),  # Center plump finger
            (0.036,  0.044, -0.032, 0.037, 0.034, 0.036, -10, -26), # Rear outer finger
        ]
        for dx, dy, dz, rx, ry, rz, pitch_d, yaw_d in finger_specs:
            add_ellipsoid(
                bm,
                (side * (0.388 + dx), -0.062 + dy, 0.412 + dz),
                (rx, ry, rz),
                rot_deg=(pitch_d, side * 38, side * yaw_d),
                subdivisions=3,
            )

    # =========================================================================
    # 3. PLUMP CHIBI LEGS + FLAT-SOLE FORWARD BOOTIE FEET (Z = 0.0)
    # =========================================================================
    for side in (-1.0, 1.0):
        add_ellipsoid(bm, (side * 0.122, 0.002, 0.255), (0.112, 0.115, 0.110), subdivisions=3)
        add_tapered_limb(
            bm,
            (side * 0.125, -0.002, 0.245),
            (side * 0.126, -0.012, 0.085),
            0.104,
            0.092,
            rings=6,
        )
        # Forward-extending cozy bootie foot (flat sole Z=0)
        add_ellipsoid(bm, (side * 0.126, -0.048, 0.052), (0.098, 0.132, 0.064), subdivisions=3)
        # 3 subtle rounded front bootie toe cushions
        for tx_off in (-0.042, 0.0, 0.042):
            add_ellipsoid(
                bm,
                (side * 0.126 + tx_off, -0.154, 0.042),
                (0.032, 0.038, 0.038),
                subdivisions=2,
            )

    # =========================================================================
    # 4. ROUND POM-POM CORGI TAIL
    # =========================================================================
    add_ellipsoid(bm, (0.0, 0.228, 0.318), (0.078, 0.080, 0.076), subdivisions=3)

    # =========================================================================
    # 5. LIVELY PARTY ANIMALS CHIBI HEAD + SQUISHY CHEEKS + EXPRESSIVE BROWS + EARS
    # =========================================================================
    # Full, expressive apple-chibi cranium (slightly wider & softer)
    add_ellipsoid(bm, (0.0, 0.002, 0.872), (0.252, 0.232, 0.210), subdivisions=3)
    # Squishy, huggable lower cheeks + fluffy 2-step Corgi cheek tufts + soft expressive brow cushions
    for side in (-1.0, 1.0):
        add_ellipsoid(bm, (side * 0.152, -0.062, 0.798), (0.156, 0.150, 0.112), subdivisions=3)
        add_ellipsoid(bm, (side * 0.262, -0.025, 0.818), (0.060, 0.052, 0.040), rot_deg=(0, side * -18, 0), subdivisions=2)
        add_ellipsoid(bm, (side * 0.250, -0.028, 0.774), (0.056, 0.050, 0.038), rot_deg=(0, side * 12, 0), subdivisions=2)
        # Subtle soft plush eyebrow cushions above the eyes for lively friendly expression
        add_ellipsoid(bm, (side * 0.104, -0.184, 0.934), (0.046, 0.032, 0.024), rot_deg=(0, side * 14, side * -10), subdivisions=2)

    # Marshmallow snout cushion + plump `:3` smile pads + soft compact chin
    add_ellipsoid(bm, (0.0, -0.208, 0.808), (0.118, 0.110, 0.076), rot_deg=(8, 0, 0), subdivisions=3)
    for side in (-1.0, 1.0):
        add_ellipsoid(bm, (side * 0.052, -0.262, 0.794), (0.058, 0.052, 0.044), subdivisions=3)
    add_ellipsoid(bm, (0.0, -0.214, 0.760), (0.084, 0.078, 0.036), subdivisions=3)

    # Broad, friendly, thick-rimmed concave Corgi ears (total height ~1.19m)
    for side in (-1.0, 1.0):
        ear_ret = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        ear_rot = Euler((-0.05, side * 0.24, side * 0.16), "XYZ").to_matrix().to_4x4()
        ear_loc = Vector((side * 0.162, -0.008, 0.986))
        for v in ear_ret["verts"]:
            nx, ny, nz = v.co.x, v.co.y, v.co.z
            t = (nz + 1.0) * 0.5
            taper_x = 1.24 - 0.56 * (t ** 1.22)
            taper_y = 1.14 - 0.30 * (t ** 1.15)
            ex = nx * 0.115 * taper_x
            ey = ny * 0.068 * taper_y
            ez = (t * 2.0 - 0.34) * 0.132
            if ny < 0.0 and 0.12 < t < 0.86:
                r_in = math.sqrt((nx / 0.72) ** 2 + ((t - 0.48) / 0.36) ** 2)
                if r_in < 1.0:
                    ey += 0.038 * ((1.0 - r_in * r_in) ** 1.3)
            v.co = ear_loc + (ear_rot @ Vector((ex, ey, ez)))

    mesh = bpy.data.meshes.new("chibi_plush_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("bo_mesh", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj

    # =========================================================================
    # 6. FINE VOXEL FUSION (`0.0085m`) + CONTROLLED SMOOTH (PRESERVES FINGERS & TUFT COLLAR!)
    # =========================================================================
    remesh = obj.modifiers.new(name="VoxelFuse", type="REMESH")
    remesh.mode = "VOXEL"
    remesh.voxel_size = 0.0088
    remesh.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=remesh.name)

    # Gentle 3-pass smooth: eliminates voxel facets WITHOUT erasing 3-finger valleys or 3 chest tufts!
    sm = obj.modifiers.new(name="PlushSmooth", type="SMOOTH")
    sm.factor = 0.48
    sm.iterations = 3
    bpy.ops.object.modifier_apply(modifier=sm.name)

    # Sculpt warm eye dimples + joyful upturned `:3` smile groove + flat soles BEFORE decimate
    for v in obj.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        if z < 0.016:
            z = 0.0
        # Soft eye socket cushions (slightly lower/wider for soulful Party Animals gaze)
        if y < -0.12 and 0.80 < z < 0.93 and 0.04 < abs(x) < 0.18:
            ed = math.sqrt(((abs(x) - 0.108) / 0.050) ** 2 + ((z - 0.865) / 0.050) ** 2)
            if ed < 1.0:
                y += 0.020 * ((1.0 - ed * ed) ** 1.5)
        # Playful upturned `:3` smile crease with happy raised mouth corners!
        if y < -0.22 and 0.735 < z < 0.815 and abs(x) < 0.112:
            sm_z = 0.764 + 0.009 * math.cos(min(math.pi, abs(x) / 0.036 * math.pi)) + 0.032 * ((abs(x) / 0.105) ** 2)
            d_sm = abs(z - sm_z)
            if d_sm < 0.015:
                indent = math.cos((d_sm / 0.015) * math.pi * 0.5) ** 1.5
                fade_x = max(0.0, 1.0 - (abs(x) / 0.112) ** 2)
                y += 0.014 * indent * fade_x
        v.co = Vector((x, y, z))

    # Decimate cleanly to ~4,200 body tris (total ~5,280 tris <= 5,500 budget)
    obj.data.calc_loop_triangles()
    cur_tris = len(obj.data.loop_triangles)
    target_body_tris = 4200
    if cur_tris > target_body_tris:
        dec = obj.modifiers.new(name="BudgetDecimate", type="DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = target_body_tris / float(cur_tris)
        dec.use_collapse_triangulate = False
        bpy.ops.object.modifier_apply(modifier=dec.name)

    min_z = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        if v.co.z < min_z + 0.010:
            v.co.z = 0.0
        elif min_z < 0.0:
            v.co.z -= min_z

    for p in obj.data.polygons:
        p.use_smooth = True

    return obj


def rgb_from_hex(hex_str):
    h = hex_str.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    def to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (to_lin(r), to_lin(g), to_lin(b), 1.0)


def paint_chibi_albedo(plush_obj):
    """Paint vibrant, warm Party Animals golden-honey plush fleece with crisp collar & finger shading."""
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

    # Rich, lively, warm honey-amber Party Animals palette (high-appeal saturation, zero washed-out gray!)
    tan_col = (240 / 255.0, 150 / 255.0, 56 / 255.0)     # Rich warm golden-honey (#F09638)
    tan_warm = (206 / 255.0, 114 / 255.0, 32 / 255.0)    # Deep cozy dorsal amber
    cream_col = (250 / 255.0, 242 / 255.0, 226 / 255.0)  # Warm plush vanilla cream (#FAF2E2)
    cream_sh = (212 / 255.0, 190 / 255.0, 162 / 255.0)   # Warm soft crease/tuft AO tint
    pink_col = (244 / 255.0, 160 / 255.0, 176 / 255.0)   # Lush pastel rose pink
    blush_col = (248 / 255.0, 132 / 255.0, 132 / 255.0)  # Lively warm rosy cheek blush
    smile_col = (124 / 255.0, 78 / 255.0, 52 / 255.0)    # Warm espresso plush smile thread

    def mix_col(c0, c1, a):
        a = max(0.0, min(1.0, a))
        return (c0[0] + (c1[0] - c0[0]) * a, c0[1] + (c1[1] - c0[1]) * a, c0[2] + (c1[2] - c0[2]) * a)

    def eval_color(x, y, z, ny):
        dorsal = smoothstep(-0.02, 0.18, y) * smoothstep(0.24, 0.80, z)
        col = mix_col(tan_col, tan_warm, dorsal * 0.16)

        # 1. Cream belly oval + V-scalloped 3-tuft chest collar
        belly_d = math.sqrt((x / 0.168) ** 2 + ((z - 0.405) / 0.215) ** 2)
        if y < -0.02:
            belly_m = (1.0 - smoothstep(0.84, 1.00, belly_d)) * smoothstep(-0.02, -0.10, y)
            # Collar follows the exact 3 sculpted teardrop tufts
            lobe_wave = 0.042 * (abs(math.cos(x * math.pi * 13.0)) ** 0.75)
            bib_bottom = 0.545 - lobe_wave + 0.18 * (abs(x) ** 1.4)
            bib_m = (1.0 - smoothstep(0.140, 0.178, abs(x))) * smoothstep(bib_bottom - 0.015, bib_bottom + 0.015, z) * (1.0 - smoothstep(0.71, 0.74, z)) * smoothstep(-0.05, -0.12, y)
            col = mix_col(col, cream_col, max(belly_m, bib_m))

            # Soft warm underside shadow right along the scalloped edge of the 3 chest tufts!
            d_bib_edge = abs(z - bib_bottom)
            if d_bib_edge < 0.026 and abs(x) < 0.148 and y < -0.11:
                edge_sh = (1.0 - smoothstep(0.0, 0.026, d_bib_edge)) * 0.44
                col = mix_col(col, cream_sh, edge_sh)

        # 2. Broad soft-airbrushed cream muzzle & sweeping Corgi cheek mask
        cheek_lift = 0.046 * smoothstep(0.08, 0.22, abs(x))
        muzzle_d = math.sqrt((x / 0.272) ** 2 + ((z - (0.788 + cheek_lift)) / 0.088) ** 2)
        if y < 0.05:
            muzzle_m = (1.0 - smoothstep(0.80, 1.00, muzzle_d)) * smoothstep(0.05, -0.05, y)
            col = mix_col(col, cream_col, muzzle_m)

        # 2b. Lively airbrushed rosy cheek blushes under outer eyes
        if y < -0.09 and 0.79 < z < 0.88:
            blush_d = math.sqrt(((abs(x) - 0.156) / 0.054) ** 2 + ((z - 0.828) / 0.036) ** 2)
            blush_m = (1.0 - smoothstep(0.08, 1.0, blush_d)) * smoothstep(-0.09, -0.16, y)
            col = mix_col(col, blush_col, blush_m * 0.50)

        # 2c. Cute Corgi cream eyebrow dots above eyes (classic Party Animals Nemo warmth!)
        if y < -0.13 and 0.91 < z < 0.97 and 0.06 < abs(x) < 0.15:
            brow_d = math.sqrt(((abs(x) - 0.104) / 0.034) ** 2 + ((z - 0.936) / 0.020) ** 2)
            brow_m = (1.0 - smoothstep(0.25, 1.0, brow_d)) * smoothstep(-0.13, -0.18, y)
            col = mix_col(col, cream_col, brow_m * 0.78)

        # 3. Wide soft-domed Corgi forehead blaze
        if -0.34 < y < -0.06 and 0.80 < z < 1.05:
            blaze_d = math.sqrt((x / 0.055) ** 2 + ((z - 0.908) / 0.135) ** 2)
            blaze_m = (1.0 - smoothstep(0.68, 1.00, blaze_d)) * smoothstep(0.79, 0.83, z)
            col = mix_col(col, cream_col, blaze_m)

        # 4. Cream paw socks + subtle finger-valley shadow shading so all 3 fingers pop!
        arm_proj = (abs(x) - 0.170) * 0.78 + (0.585 - z) * 0.62
        arm_sock_m = smoothstep(0.175, 0.205, arm_proj) * smoothstep(0.27, 0.31, abs(x)) * (1.0 - smoothstep(0.51, 0.56, z))
        col = mix_col(col, cream_col, arm_sock_m)
        # Subtle warm crease shading between the 3 plump paw fingers
        if abs(x) > 0.375 and 0.33 < z < 0.44:
            v1 = abs(y - (-0.092))
            v2 = abs(y - (-0.042))
            valley = max(1.0 - smoothstep(0.0, 0.017, v1), 1.0 - smoothstep(0.0, 0.017, v2))
            col = mix_col(col, cream_sh, valley * 0.46 * smoothstep(0.375, 0.415, abs(x)))

        # 4b. Soft pink paw pads on palm underside
        if abs(x) > 0.34 and z < 0.42 and y < 0.01:
            pad_d = math.sqrt(((abs(x) - 0.398) / 0.036) ** 2 + ((y + 0.062) / 0.036) ** 2)
            pad_m = (1.0 - smoothstep(0.60, 1.0, pad_d)) * (1.0 - smoothstep(0.36, 0.40, z))
            col = mix_col(col, pink_col, pad_m * 0.92)

        # 5. Crisp level cream bootie socks on feet
        leg_sock_m = 1.0 - smoothstep(0.098, 0.116, z)
        col = mix_col(col, cream_col, leg_sock_m)

        # 6. Lush wide pastel-pink concave inner ear pocket
        if y < 0.03 and ny < -0.15 and 0.980 < z < 1.195 and 0.085 < abs(x) < 0.275:
            ax = abs(x) - 0.162
            az = z - 0.986
            lx = ax * math.cos(0.24) - az * math.sin(0.24)
            lz = ax * math.sin(0.24) + az * math.cos(0.24)
            if 0.01 < lz < 0.175:
                t_e = (lz - 0.01) / 0.165
                max_w = 0.068 * (1.16 - 0.46 * t_e)
                in_ear_m = (1.0 - smoothstep(max_w * 0.56, max_w * 0.86, abs(lx))) * smoothstep(0.01, 0.035, lz) * (1.0 - smoothstep(0.145, 0.175, lz))
                col = mix_col(col, pink_col, in_ear_m)

        # 7. Playful upturned `:3` smile thread + soft warm fold AO under chin & eye sockets
        if y < -0.22 and 0.74 < z < 0.815 and abs(x) < 0.112:
            sm_z = 0.764 + 0.009 * math.cos(min(math.pi, abs(x) / 0.036 * math.pi)) + 0.032 * ((abs(x) / 0.105) ** 2)
            d_sm = abs(z - sm_z)
            if d_sm < 0.011:
                sm_m = (1.0 - smoothstep(0.0, 0.011, d_sm)) * max(0.0, 1.0 - (abs(x) / 0.112) ** 2)
                col = mix_col(col, smile_col, sm_m * 0.58)

        # Soft warm chin-to-neck shadow crease (defines the tucked chibi neck!)
        chin_ao = (1.0 - smoothstep(0.0, 0.032, abs(z - 0.705))) * smoothstep(-0.04, -0.15, y) * (1.0 - smoothstep(0.10, 0.18, abs(x))) * 0.18
        eye_ao = 0.0
        if y < -0.14 and 0.81 < z < 0.92 and 0.05 < abs(x) < 0.17:
            ed = math.sqrt(((abs(x) - 0.108) / 0.050) ** 2 + ((z - 0.865) / 0.050) ** 2)
            if ed < 1.0:
                eye_ao = (1.0 - ed * ed) * 0.18
        groin_ao = (1.0 - smoothstep(0.0, 0.048, abs(x))) * (1.0 - smoothstep(0.0, 0.042, abs(z - 0.16))) * 0.08
        ao = min(0.24, chin_ao + eye_ao + groin_ao)
        col = (col[0] * (1.0 - ao), col[1] * (1.0 - ao), col[2] * (1.0 - ao))

        # Subtle tactile short-pile fleece variation
        h = math.sin(x * 197.3 + y * 349.1 + z * 113.7) * 43758.5453
        felt = ((h - math.floor(h)) - 0.5) * 0.022
        return (
            max(0.0, min(1.0, col[0] + felt)),
            max(0.0, min(1.0, col[1] + felt)),
            max(0.0, min(1.0, col[2] + felt)),
        )

    pixels = [0.0] * (img_size * img_size * 4)
    filled = bytearray(img_size * img_size)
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
                    p_idx = py * img_size + px
                    idx = p_idx * 4
                    pixels[idx], pixels[idx + 1], pixels[idx + 2], pixels[idx + 3] = r, g, b, 1.0
                    filled[p_idx] = 1

    # 4-pixel UV island dilation bleed so bilinear filtering & mipmaps NEVER show UV seam cracks!
    for _ in range(4):
        next_filled = bytearray(filled)
        next_pixels = list(pixels)
        for py in range(img_size):
            row = py * img_size
            for px in range(img_size):
                p_idx = row + px
                if filled[p_idx]:
                    continue
                r_sum = g_sum = b_sum = 0.0
                cnt = 0
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ny, nx = py + dy, px + dx
                    if 0 <= ny < img_size and 0 <= nx < img_size:
                        n_idx = ny * img_size + nx
                        if filled[n_idx]:
                            n4 = n_idx * 4
                            r_sum += pixels[n4]
                            g_sum += pixels[n4 + 1]
                            b_sum += pixels[n4 + 2]
                            cnt += 1
                if cnt > 0:
                    idx = p_idx * 4
                    next_pixels[idx] = r_sum / cnt
                    next_pixels[idx + 1] = g_sum / cnt
                    next_pixels[idx + 2] = b_sum / cnt
                    next_pixels[idx + 3] = 1.0
                    next_filled[p_idx] = 1
        filled = next_filled
        pixels = next_pixels

    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(pixels)
    img.filepath_raw = ALBEDO_PATH
    img.file_format = "PNG"
    img.save()

    # Generate a real seamless 256x256 brushed short-fur tangent-space normal map (exported to glTF!)
    norm_size = 256
    norm_img = bpy.data.images.new("bo_chibi_normal", width=norm_size, height=norm_size, alpha=False)
    norm_pixels = [0.0] * (norm_size * norm_size * 4)
    for py in range(norm_size):
        for px in range(norm_size):
            # Multi-scale directional plush fleece fibers (soft vertical/diagonal short fur tufts)
            u = (px / norm_size) * math.pi * 2.0
            v = (py / norm_size) * math.pi * 2.0
            dx = (
                math.cos(u * 24.0 + math.sin(v * 10.0) * 1.6) * 0.22
                + math.sin(u * 52.0 - v * 18.0) * 0.14
            )
            dy = (
                math.sin(v * 18.0 + math.cos(u * 14.0) * 1.2) * 0.16
                + math.cos(u * 38.0 + v * 44.0) * 0.10
            )
            inv_len = 1.0 / math.sqrt(dx * dx + dy * dy + 1.0)
            idx = (py * norm_size + px) * 4
            norm_pixels[idx] = (-dx * inv_len) * 0.5 + 0.5
            norm_pixels[idx + 1] = (-dy * inv_len) * 0.5 + 0.5
            norm_pixels[idx + 2] = (1.0 * inv_len) * 0.5 + 0.5
            norm_pixels[idx + 3] = 1.0
    norm_img.colorspace_settings.name = "Non-Color"
    norm_img.pixels.foreach_set(norm_pixels)
    norm_img.filepath_raw = NORMAL_PATH
    norm_img.file_format = "PNG"
    norm_img.save()

    # Tactile Party Animals velvet plush shader using canonical `MattePlushFur` name (picked up by Three.js!)
    plush_mat = bpy.data.materials.new("MattePlushFur")
    plush_mat.use_nodes = True
    p_nodes = plush_mat.node_tree.nodes
    p_links = plush_mat.node_tree.links
    p_nodes.clear()
    p_out = p_nodes.new("ShaderNodeOutputMaterial")
    p_bsdf = p_nodes.new("ShaderNodeBsdfPrincipled")
    p_bsdf.inputs["Roughness"].default_value = 0.90
    if "Specular IOR Level" in p_bsdf.inputs:
        p_bsdf.inputs["Specular IOR Level"].default_value = 0.08
    if "Sheen Weight" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Weight"].default_value = 0.78
    if "Sheen Roughness" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Roughness"].default_value = 0.45
    if "Sheen Tint" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Tint"].default_value = (1.0, 0.95, 0.85, 1.0)
    p_tex = p_nodes.new("ShaderNodeTexImage")
    p_tex.image = img
    p_links.new(p_tex.outputs["Color"], p_bsdf.inputs["Base Color"])

    # Baked tangent-space plush fur normal map (100% glTF 2.0 compatible for Three.js + Blender!)
    n_tex = p_nodes.new("ShaderNodeTexImage")
    n_tex.image = norm_img
    n_map = p_nodes.new("ShaderNodeNormalMap")
    n_map.inputs["Strength"].default_value = 0.45
    p_links.new(n_tex.outputs["Color"], n_map.inputs["Color"])
    p_links.new(n_map.outputs["Normal"], p_bsdf.inputs["Normal"])

    p_links.new(p_bsdf.outputs["BSDF"], p_out.inputs["Surface"])
    plush_obj.data.materials.clear()
    plush_obj.data.materials.append(plush_mat)


def add_soulful_face_features(body_obj):
    """
    Create deeply expressive, glossy Party Animals eyes (`EyeIrisGloss`), starry dual
    catchlights (`EyeCatchlight`), warm chocolate nose (`SnoutGloss`), and cute puppy tongue peek.
    """
    eye_mat = bpy.data.materials.new("EyeIrisGloss")
    eye_mat.use_nodes = True
    e_bsdf = next(n for n in eye_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    e_bsdf.inputs["Base Color"].default_value = rgb_from_hex("#120B09")
    e_bsdf.inputs["Roughness"].default_value = 0.04
    if "Coat Weight" in e_bsdf.inputs:
        e_bsdf.inputs["Coat Weight"].default_value = 1.0
    if "Coat Roughness" in e_bsdf.inputs:
        e_bsdf.inputs["Coat Roughness"].default_value = 0.02

    glint_mat = bpy.data.materials.new("EyeCatchlight")
    glint_mat.use_nodes = True
    g_bsdf = next(n for n in glint_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    g_bsdf.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    g_bsdf.inputs["Roughness"].default_value = 0.05
    if "Emission Color" in g_bsdf.inputs:
        g_bsdf.inputs["Emission Color"].default_value = (1.0, 0.99, 0.96, 1.0)
    if "Emission Strength" in g_bsdf.inputs:
        g_bsdf.inputs["Emission Strength"].default_value = 0.95

    nose_mat = bpy.data.materials.new("SnoutGloss")
    nose_mat.use_nodes = True
    n_bsdf = next(n for n in nose_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    n_bsdf.inputs["Base Color"].default_value = rgb_from_hex("#472416")
    n_bsdf.inputs["Roughness"].default_value = 0.18
    if "Coat Weight" in n_bsdf.inputs:
        n_bsdf.inputs["Coat Weight"].default_value = 0.45

    tongue_mat = bpy.data.materials.new("TonguePinkMat")
    tongue_mat.use_nodes = True
    t_bsdf = next(n for n in tongue_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    t_bsdf.inputs["Base Color"].default_value = rgb_from_hex("#F48A9E")
    t_bsdf.inputs["Roughness"].default_value = 0.35

    def min_ray_y(cx, cz, radius, fallback_y):
        best_y = None
        for dx in (-radius, 0.0, radius):
            for dz in (-radius, 0.0, radius):
                hit, loc, _norm, _idx = body_obj.ray_cast(Vector((cx + dx, -1.0, cz + dz)), Vector((0.0, 1.0, 0.0)))
                if hit and (best_y is None or loc.y < best_y):
                    best_y = loc.y
        return best_y if best_y is not None else fallback_y

    parts = []
    # Slightly larger, lower-set soulful eyes for irresistible Party Animals charm!
    for side in (1.0, -1.0):
        ex = side * 0.108
        ez = 0.865
        ey = min_ray_y(ex, ez, 0.015, -0.215) + 0.016
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1.0, location=(ex, ey, ez))
        eye = bpy.context.active_object
        eye.scale = (0.042, 0.030, 0.047)
        eye.rotation_euler = (0.0, 0.0, side * -0.14)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        eye.data.materials.append(eye_mat)
        for p in eye.data.polygons:
            p.use_smooth = True
        parts.append(eye)

        # Crisp upper-left starry catchlight
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=8, ring_count=6, radius=1.0,
            location=(ex - 0.015, ey - 0.027, ez + 0.016),
        )
        glint1 = bpy.context.active_object
        glint1.scale = (0.009, 0.0045, 0.010)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        glint1.data.materials.append(glint_mat)
        for p in glint1.data.polygons:
            p.use_smooth = True
        parts.append(glint1)

        # Tiny secondary lower-right dewdrop glint
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=6, ring_count=5, radius=1.0,
            location=(ex + 0.013, ey - 0.027, ez - 0.014),
        )
        glint2 = bpy.context.active_object
        glint2.scale = (0.0045, 0.0032, 0.0045)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        glint2.data.materials.append(glint_mat)
        for p in glint2.data.polygons:
            p.use_smooth = True
        parts.append(glint2)

    # Soft rounded-triangle warm chocolate nose nestled on tip of marshmallow snout
    nz = 0.822
    ny = min_ray_y(0.0, nz, 0.018, -0.295) + 0.009
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=1.0, location=(0.0, 0.0, 0.0))
    nose = bpy.context.active_object
    for v in nose.data.vertices:
        taper = 1.0 + 0.18 * v.co.z
        v.co = Vector((v.co.x * 0.046 * taper, v.co.y * 0.028 + ny, v.co.z * 0.031 + nz))
    nose.data.materials.append(nose_mat)
    for p in nose.data.polygons:
        p.use_smooth = True
    parts.append(nose)

    # Adorable tiny pastel-pink puppy tongue peek tucked under the `:3` smile!
    tz = 0.758
    ty = min_ray_y(0.0, tz, 0.012, -0.278) + 0.004
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=1.0, location=(0.0, ty, tz))
    tongue = bpy.context.active_object
    tongue.scale = (0.022, 0.014, 0.018)
    tongue.rotation_euler = (math.radians(22), 0.0, 0.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    tongue.data.materials.append(tongue_mat)
    for p in tongue.data.polygons:
        p.use_smooth = True
    parts.append(tongue)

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
        return co.y < -0.17 and 0.81 < co.z < 0.93 and 0.05 < abs(co.x) < 0.17

    def is_muzzle(co):
        return co.y < -0.18 and 0.72 < co.z < 0.81 and abs(co.x) < 0.13

    make_key("blink", lambda co: Vector((co.x, co.y, 0.865 + (co.z - 0.865) * 0.15)) if is_eye(co) else co)
    make_key("eyes_x", lambda co: Vector((co.x * 0.92, co.y, 0.865 + (co.z - 0.865) * 0.45)) if is_eye(co) else co)
    make_key("eyes_happy", lambda co: Vector((co.x, co.y, co.z + 0.014 if co.z > 0.865 else co.z + 0.022)) if is_eye(co) else co)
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
    arm_l_segs = [("upper_arm_l", Vector((-0.175, -0.005, 0.595)), Vector((-0.305, -0.012, 0.490))),
                  ("forearm_l", Vector((-0.305, -0.012, 0.490)), Vector((-0.430, -0.024, 0.390)))]
    arm_r_segs = [("upper_arm_r", Vector((0.175, -0.005, 0.595)), Vector((0.305, -0.012, 0.490))),
                  ("forearm_r", Vector((0.305, -0.012, 0.490)), Vector((0.430, -0.024, 0.390)))]
    leg_l_segs = [("thigh_l", Vector((-0.125, 0.0, 0.27)), Vector((-0.125, -0.008, 0.14))),
                  ("shin_l", Vector((-0.125, -0.008, 0.14)), Vector((-0.125, -0.025, 0.02)))]
    leg_r_segs = [("thigh_r", Vector((0.125, 0.0, 0.27)), Vector((0.125, -0.008, 0.14))),
                  ("shin_r", Vector((0.125, -0.008, 0.14)), Vector((0.125, -0.025, 0.02)))]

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
        if p.z > 0.715:
            if p.z > 0.990 and abs(p.x) > 0.085:
                bname = "fx_ear_r" if p.x > 0 else "fx_ear_l"
                w_ear = smoothstep(0.990, 1.065, p.z)
                add_norm(v.index, {bname: w_ear, "head": 1.0 - w_ear})
            else:
                add_norm(v.index, {"head": 1.0})
            continue

        if p.z > 0.675 and abs(p.x) < 0.17:
            w_head = smoothstep(0.675, 0.715, p.z)
            add_norm(v.index, {"head": w_head, "chest": 1.0 - w_head})
            continue

        if p.y > 0.165 and 0.22 < p.z < 0.42 and abs(p.x) < 0.095:
            w_tail = smoothstep(0.165, 0.210, p.y)
            add_norm(v.index, {
                "fx_tail_1": 0.65 * w_tail,
                "fx_tail_2": 0.35 * w_tail,
                "pelvis": 1.0 - w_tail,
            })
            continue

        if abs(p.x) > 0.160 and 0.30 < p.z < 0.67:
            segs = arm_l_segs if p.x < 0 else arm_r_segs
            d0 = pt_seg_dist(p, segs[0][1], segs[0][2])
            d1 = pt_seg_dist(p, segs[1][1], segs[1][2])
            d_min = min(d0, d1)
            if d_min < 0.145:
                arm_blend = smoothstep(0.160, 0.230, abs(p.x)) * (1.0 - smoothstep(0.105, 0.145, d_min))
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

        add_norm(v.index, torso_weights(p.z))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    clear_scene()
    arm_obj = create_armature()

    chibi_mesh = build_seamless_sculpted_plushie()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    paint_chibi_albedo(chibi_mesh)
    add_soulful_face_features(chibi_mesh)
    add_chibi_shape_keys(chibi_mesh)
    bind_chibi_weights(chibi_mesh, arm_obj)

    tri_count = sum(max(0, len(p.vertices) - 2) for p in chibi_mesh.data.polygons)
    z_min = min(v.co.z for v in chibi_mesh.data.vertices)
    z_max = max(v.co.z for v in chibi_mesh.data.vertices)
    print(f"[bonkimals_base_chibi V3] voxel-fused tris={tri_count} z=[{z_min:.4f}, {z_max:.4f}] bones={len(arm_obj.data.bones)} keys={len(chibi_mesh.data.shape_keys.key_blocks)}")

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
    print(f"[bonkimals_base_chibi V3] Saved {BLEND_PATH} & exported {RAW_GLB_PATH}")


if __name__ == "__main__":
    main()
