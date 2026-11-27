import math
import os
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = r"c:\laragon\www\platform-web\scripts\blender\sources"
BLEND_PATH = os.path.join(OUT_DIR, "bo.blend")
GLB_PATH = os.path.join(OUT_DIR, "bo_blender_lod0.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "bo_albedo.png")

# Exact 28-bone contract from poseAnimations.mjs / bm-protocol (indices 0..27)
CANONICAL_28_BONES = [
    ("pelvis", None, (0.0, 0.0, 0.40), (0.0, 0.0, 0.50)),
    ("spine_01", "pelvis", (0.0, 0.0, 0.50), (0.0, 0.0, 0.60)),
    ("spine_02", "spine_01", (0.0, 0.0, 0.60), (0.0, 0.0, 0.72)),
    ("spine_03", "spine_02", (0.0, 0.0, 0.72), (0.0, 0.0, 0.82)),
    ("neck", "spine_03", (0.0, 0.0, 0.82), (0.0, 0.0, 0.90)),
    ("head", "neck", (0.0, 0.0, 0.90), (0.0, 0.0, 1.34)),
    ("clavicle_l", "spine_03", (-0.14, 0.0, 0.76), (-0.23, 0.0, 0.72)),
    ("upper_arm_l", "clavicle_l", (-0.23, 0.0, 0.72), (-0.36, -0.01, 0.60)),
    ("forearm_l", "upper_arm_l", (-0.36, -0.01, 0.60), (-0.48, -0.02, 0.49)),
    ("hand_l", "forearm_l", (-0.48, -0.02, 0.49), (-0.56, -0.02, 0.44)),
    ("clavicle_r", "spine_03", (0.14, 0.0, 0.76), (0.23, 0.0, 0.72)),
    ("upper_arm_r", "clavicle_r", (0.23, 0.0, 0.72), (0.36, -0.01, 0.60)),
    ("forearm_r", "upper_arm_r", (0.36, -0.01, 0.60), (0.48, -0.02, 0.49)),
    ("hand_r", "forearm_r", (0.48, -0.02, 0.49), (0.56, -0.02, 0.44)),
    ("thigh_l", "pelvis", (-0.15, 0.0, 0.34), (-0.15, -0.01, 0.18)),
    ("shin_l", "thigh_l", (-0.15, -0.01, 0.18), (-0.15, -0.02, 0.07)),
    ("foot_l", "shin_l", (-0.15, -0.02, 0.07), (-0.15, -0.08, 0.02)),
    ("toe_l", "foot_l", (-0.15, -0.08, 0.02), (-0.15, -0.14, 0.01)),
    ("thigh_r", "pelvis", (0.15, 0.0, 0.34), (0.15, -0.01, 0.18)),
    ("shin_r", "thigh_r", (0.15, -0.01, 0.18), (0.15, -0.02, 0.07)),
    ("foot_r", "shin_r", (0.15, -0.02, 0.07), (0.15, -0.08, 0.02)),
    ("toe_r", "foot_r", (0.15, -0.08, 0.02), (0.15, -0.14, 0.01)),
    ("tail_01", "pelvis", (0.0, 0.22, 0.40), (0.0, 0.29, 0.41)),
    ("tail_02", "tail_01", (0.0, 0.29, 0.41), (0.0, 0.35, 0.42)),
    ("ear_l", "head", (-0.19, 0.0, 1.24), (-0.24, 0.0, 1.48)),
    ("ear_r", "head", (0.19, 0.0, 1.24), (0.24, 0.0, 1.48)),
    ("reserved_26", "hand_l", (-0.56, -0.02, 0.44), (-0.60, -0.02, 0.42)),
    ("reserved_27", "hand_r", (0.56, -0.02, 0.44), (0.60, -0.02, 0.42)),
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


def create_armature():
    arm_data = bpy.data.armatures.new("BonkimalsArmatureData")
    arm_obj = bpy.data.objects.new("BonkimalsArmature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    edit_bones = arm_data.edit_bones
    bone_map = {}
    for name, parent_name, head, tail in CANONICAL_28_BONES:
        eb = edit_bones.new(name)
        eb.head = Vector(head)
        eb.tail = Vector(tail)
        if parent_name:
            eb.parent = bone_map[parent_name]
            eb.use_connect = False
        bone_map[name] = eb
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0))) if edge1 != edge0 else (1.0 if x >= edge1 else 0.0)
    return t * t * (3.0 - 2.0 * t)


def make_quad_sphere(name, levels=3):
    """Create a silky-smooth all-quad subdivided cube-sphere (levels=3 -> 384 quads = 768 tris)."""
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


def build_connected_subd_body():
    """
    Build ONE 100% connected, watertight, all-quad Catmull-Clark Sub-D plushie torso+arms+legs+tail
    using Blender's SKIN modifier + Subdivision Surface (Level 2). Zero shoulder/hip/leg seams!
    """
    mesh = bpy.data.meshes.new("bo_skin_mesh")
    obj = bpy.data.objects.new("bo_mesh", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj

    nodes = {
        "pelvis": (0.0,  0.028, 0.35, 0.36, 0.36),
        "belly":  (0.0, -0.060, 0.53, 0.36, 0.36),
        "chest":  (0.0, -0.022, 0.72, 0.295, 0.275),
        # Extend neck cleanly UP INSIDE the skull (z=1.12) so SKIN shrinkage NEVER leaves a Side-view neck slit!
        "neck":   (0.0, -0.010, 1.12, 0.245, 0.240),

        # Right & Left A-pose arms (~42 deg, thick plush cylinders with zero wrist pinch!)
        "sh_r":    (0.24, -0.01, 0.71, 0.128, 0.120),
        "arm_r":   (0.40, -0.01, 0.57, 0.120, 0.112),
        "wrist_r": (0.505, -0.02, 0.475, 0.114, 0.106),

        "sh_l":    (-0.24, -0.01, 0.71, 0.128, 0.120),
        "arm_l":   (-0.40, -0.01, 0.57, 0.120, 0.112),
        "wrist_l": (-0.505, -0.02, 0.475, 0.114, 0.106),

        # Right & Left sturdy vertical leg pillars ending cleanly inside chunky flat-bottomed bootie feet
        "hip_r":   (0.152,  0.01, 0.30, 0.152, 0.156),
        "ankle_r": (0.152, -0.01, 0.08, 0.142, 0.144),

        "hip_l":   (-0.152,  0.01, 0.30, 0.152, 0.156),
        "ankle_l": (-0.152, -0.01, 0.08, 0.142, 0.144),
    }

    edges = [
        ("pelvis", "belly"), ("belly", "chest"), ("chest", "neck"),
        ("chest", "sh_r"), ("sh_r", "arm_r"), ("arm_r", "wrist_r"),
        ("chest", "sh_l"), ("sh_l", "arm_l"), ("arm_l", "wrist_l"),
        ("pelvis", "hip_r"), ("hip_r", "ankle_r"),
        ("pelvis", "hip_l"), ("hip_l", "ankle_l"),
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
    skin_mod.branch_smoothing = 0.55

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
    sm.factor = 0.45
    sm.iterations = 2
    bpy.ops.object.modifier_apply(modifier=sm.name)

    min_z = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z -= min_z
        if v.co.z < 0.025:
            v.co.z = 0.0
        x, y, z = v.co.x, v.co.y, v.co.z
        # Subtle 3-toe plush scallops on hand paws & bootie feet
        if abs(x) > 0.51 and 0.36 < z < 0.56:
            toe_w = smoothstep(0.51, 0.59, abs(x))
            x += math.copysign(0.015 * toe_w * (0.5 + 0.5 * math.cos((y + 0.02) * 44.0)), x)
        if y < -0.10 and 0.01 < z < 0.11 and 0.05 < abs(x) < 0.27:
            toe_w = smoothstep(-0.10, -0.17, y)
            y -= 0.012 * toe_w * (0.5 + 0.5 * math.cos((abs(x) - 0.155) * 52.0))
        v.co = Vector((x, y, z))

    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def build_subd_head_and_ears():
    """
    Build silky-smooth Level-3 all-quad Corgi head + wide concave-pocket ears
    matching bo-turnaround.png's soft round jowls, blunt marshmallow snout & high eyes.
    """
    head = make_quad_sphere("bo_head", levels=3)  # 384 quads = 768 tris
    for v in head.data.vertices:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        # Plump round Corgi apple dome (full temples + soft lower cheeks, zero diamond/spinning-top!)
        rx, ry, rz = 0.346, 0.308, 0.276
        temple_full = 0.036 * math.exp(-((nz - 0.35) / 0.38) ** 2)
        cheek_curve = 1.0 + temple_full + 0.028 * math.exp(-((nz + 0.34) / 0.45) ** 2)
        x = nx * rx * cheek_curve
        y = ny * ry
        z = nz * rz

        if nz > 0.62:
            z -= 0.016 * smoothstep(0.62, 1.0, nz)
        # Soft rounded cushion jaw bottom
        if nz < -0.74:
            z += 0.014 * smoothstep(-0.74, -1.0, nz)

        # Gentle 2-step Corgi cheek tufts at lower jaw silhouette
        if abs(nx) > 0.72 and -0.52 < nz < 0.02 and -0.35 < ny < 0.25:
            ty = math.exp(-((ny + 0.04) / 0.26) ** 2)
            t1 = math.exp(-((nz + 0.34) / 0.10) ** 2) * 0.020
            t2 = math.exp(-((nz + 0.14) / 0.10) ** 2) * 0.015
            x += math.copysign((t1 + t2) * ty * smoothstep(0.72, 0.94, abs(nx)), nx)

        # Soft friendly forehead curve + blunt tall marshmallow snout pillow (zero angry overhanging brow cave!)
        if ny < -0.15:
            fw = smoothstep(-0.15, -0.68, ny)
            # Gentle rounded brow (<= 0.012m -> zero dark eye cave!)
            if nz > 0.05:
                brow_w = math.exp(-((nz - 0.30) / 0.32) ** 2) * math.exp(-(nx / 0.72) ** 2)
                y -= 0.012 * brow_w * fw
            # Subtle soft bridge dimple right between eyes
            if -0.10 < nz < 0.14 and abs(nx) < 0.32:
                br_d = math.sqrt((nx / 0.32) ** 2 + ((nz - 0.02) / 0.12) ** 2)
                if br_d < 1.0:
                    y += 0.010 * ((1.0 - br_d * br_d) ** 1.4) * fw

            # Tall blunt rounded marshmallow snout pillow (flatter vertical C-curve front face in Side view!)
            mz_d = math.sqrt((nx / 0.60) ** 2 + ((nz + 0.38) / 0.48) ** 2)
            if mz_d < 1.0:
                pillow = (1.0 - mz_d * mz_d) ** 0.56
                y -= 0.132 * pillow * fw
                z += 0.014 * pillow * smoothstep(-0.48, -0.05, nz)

            # Plump `:3` upper-lip pillows + fuller rounded chin
            lip_d = math.sqrt(((abs(nx) - 0.18) / 0.26) ** 2 + ((nz + 0.44) / 0.24) ** 2)
            if lip_d < 1.0:
                y -= 0.036 * ((1.0 - lip_d * lip_d) ** 1.25) * fw
            chin_d = math.sqrt((nx / 0.48) ** 2 + ((nz + 0.68) / 0.28) ** 2)
            if chin_d < 1.0:
                y -= 0.062 * ((1.0 - chin_d * chin_d) ** 1.05) * fw

            # Soft sculpted 3D `:3` smile groove
            if abs(nx) < 0.44 and -0.74 < nz < -0.38:
                sm_nz = -0.56 + 0.042 * math.cos(min(math.pi, abs(nx) / 0.16 * math.pi)) + 0.13 * ((abs(nx) / 0.40) ** 2)
                d_sm = abs(nz - sm_nz)
                if d_sm < 0.10:
                    indent = math.cos((d_sm / 0.10) * math.pi * 0.5) ** 1.6
                    fade_x = max(0.0, 1.0 - (abs(nx) / 0.44) ** 2)
                    y += 0.024 * indent * fade_x * fw

            # Gentle cushion eye sockets (0.008m -> zero fur clipping into eyeballs!)
            ed = math.sqrt(((abs(nx) - 0.38) / 0.21) ** 2 + ((nz - 0.04) / 0.21) ** 2)
            if ed < 1.0:
                y += 0.008 * ((1.0 - ed * ed) ** 1.5) * fw

        v.co = Vector((x, y - 0.01, z + 1.045))
    for p in head.data.polygons:
        p.use_smooth = True

    ear_objs = []
    for side in (1.0, -1.0):
        ear = make_quad_sphere(f"bo_ear_{'r' if side > 0 else 'l'}", levels=2)
        for v in ear.data.vertices:
            nx, ny, nz = v.co.x, v.co.y, v.co.z
            t = (nz + 1.0) * 0.5
            taper_x = 1.16 - 0.44 * (t ** 1.3)
            taper_y = 1.10 - 0.28 * (t ** 1.2)
            x = nx * 0.152 * taper_x
            y = ny * 0.088 * taper_y
            z = (t * 2.0 - 0.35) * 0.180
            if ny < 0.0 and 0.10 < t < 0.88:
                r_in = math.sqrt((nx / 0.72) ** 2 + ((t - 0.48) / 0.38) ** 2)
                if r_in < 1.0:
                    y += 0.052 * ((1.0 - r_in * r_in) ** 1.35)
            v.co = Vector((x, y, z))
        # Open slightly outward around Z (+0.16) so Side view shows the plush pink inner ear rim!
        ear.rotation_euler = (-0.04, side * 0.24, side * 0.16)
        ear.location = (side * 0.195, -0.01, 1.245)
        bpy.ops.object.select_all(action="DESELECT")
        ear.select_set(True)
        bpy.context.view_layer.objects.active = ear
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for p in ear.data.polygons:
            p.use_smooth = True
        ear_objs.append(ear)

    # Dedicated plump spherical pom-pom tail nestled snugly against the rump (zero air gap!)
    tail = make_quad_sphere("bo_tail", levels=2)
    for v in tail.data.vertices:
        v.co = Vector((v.co.x * 0.105, v.co.y * 0.105 + 0.235, v.co.z * 0.102 + 0.395))
    for p in tail.data.polygons:
        p.use_smooth = True

    # Chunky flat-bottomed 3-toe bootie feet & plump 3-toe mitten paws (all-quad SubD, zero SKIN spikes!)
    extra_parts = [head, tail] + ear_objs
    for side in (1.0, -1.0):
        # Horizontal plump bootie foot resting flat at Z = 0.0
        foot = make_quad_sphere(f"bo_foot_{'r' if side > 0 else 'l'}", levels=2)
        for v in foot.data.vertices:
            nx, ny, nz = v.co.x, v.co.y, v.co.z
            x = nx * 0.125
            y = ny * 0.145
            if ny < -0.20:
                y -= 0.014 * smoothstep(-0.20, -0.85, ny) * (0.5 + 0.5 * math.cos(nx * math.pi * 3.0))
            z = (nz + 1.0) * 0.062
            if z < 0.022:
                z = 0.0
            v.co = Vector((x + side * 0.152, y - 0.048, z))
        for p in foot.data.polygons:
            p.use_smooth = True
        extra_parts.append(foot)

        # Plump rounded 3-toe mitten paw seamlessly continuing the full wrist cylinder (zero wrist pinch!)
        paw = make_quad_sphere(f"bo_paw_{'r' if side > 0 else 'l'}", levels=2)
        for v in paw.data.vertices:
            nx, ny, nz = v.co.x, v.co.y, v.co.z
            x = nx * 0.094
            y = ny * 0.090
            z = nz * 0.080
            if nx * side > 0.25:
                x += math.copysign(0.016 * smoothstep(0.25, 0.90, nx * side) * (0.5 + 0.5 * math.cos(ny * math.pi * 3.0)), side)
            v.co = Vector((x, y, z))
        paw.rotation_euler = (0.0, side * 0.72, 0.0)
        paw.location = (side * 0.535, -0.02, 0.445)
        bpy.ops.object.select_all(action="DESELECT")
        paw.select_set(True)
        bpy.context.view_layer.objects.active = paw
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for p in paw.data.polygons:
            p.use_smooth = True
        extra_parts.append(paw)

    return extra_parts


def build_highres_chest_bib(body_obj):
    """
    Build a silky-smooth Sub-D (Level 3) 3-lobe scalloped cream chest fluff collar
    ray-cast PER-VERTEX onto the finished torso front so the 3 U-scallops visibly overhang
    proud of the belly across Front, Side, and 3/4 views!
    """
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    bib = bpy.context.active_object
    bib.name = "bo_chest_bib"
    sub = bib.modifiers.new(name="Subsurf", type="SUBSURF")
    sub.levels = 3
    sub.render_levels = 3
    bpy.ops.object.modifier_apply(modifier=sub.name)

    for v in bib.data.vertices:
        if v.co.length > 1e-6:
            v.co = v.co.normalized()
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        # 3 crisp rounded U-scallops hanging down onto the upper belly; upper edge tucks cleanly under cream chin (z≈0.855)
        lobe_u = abs(math.cos(nx * math.pi * 1.5)) ** 0.78
        scallop_drop = 0.056 * lobe_u * smoothstep(0.20, -1.0, nz)
        top_taper = 1.0 - 0.22 * smoothstep(0.30, 1.0, nz)
        x = nx * 0.188 * top_taper
        z = 0.774 + nz * 0.082 - scallop_drop

        hit, loc, _n, _i = body_obj.ray_cast(Vector((x, -1.0, z)), Vector((0.0, 1.0, 0.0)))
        if not hit:
            hit, loc, _n, _i = body_obj.ray_cast(Vector((x * 0.45, -1.0, z)), Vector((0.0, 1.0, 0.0)))
        base_y = loc.y if hit else -0.16
        # Proud overhang (~2.2 cm at scallop tips), tucking smoothly INTO the neck at top (nz -> 1.0)
        overhang = 0.022 * (1.0 - smoothstep(0.25, 0.95, nz)) * (1.0 - 0.30 * abs(nx))
        neck_tuck = 0.018 * smoothstep(0.55, 1.0, nz)
        if ny < 0.0:
            y = base_y - overhang * (0.45 + 0.55 * abs(ny)) + neck_tuck
        else:
            y = base_y + 0.014 * ny + neck_tuck
        v.co = Vector((x, y, z))
    for p in bib.data.polygons:
        p.use_smooth = True
    return bib


def rgb_from_hex(hex_str):
    h = hex_str.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    def to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (to_lin(r), to_lin(g), to_lin(b), 1.0)


def paint_plush_albedo(plush_obj):
    """Unwrap clean all-quad mesh & paint 512x512 tactile fleece albedo + soft AO + warm plush palette."""
    bpy.ops.object.select_all(action="DESELECT")
    plush_obj.select_set(True)
    bpy.context.view_layer.objects.active = plush_obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.012)
    bpy.ops.object.mode_set(mode="OBJECT")

    uv_layer = plush_obj.data.uv_layers.active
    if uv_layer:
        for loop in uv_layer.data:
            loop.uv.x = max(0.004, min(0.996, loop.uv.x))
            loop.uv.y = max(0.004, min(0.996, loop.uv.y))

    img_size = 512
    img = bpy.data.images.new("bo_albedo", width=img_size, height=img_size, alpha=False)
    mesh = plush_obj.data
    uv_data = mesh.uv_layers.active.data
    mesh.calc_loop_triangles()

    tan_col = (237 / 255.0, 160 / 255.0, 70 / 255.0)     # #EDA046 warm golden-apricot
    tan_dark = (206 / 255.0, 126 / 255.0, 46 / 255.0)
    cream_col = (245 / 255.0, 236 / 255.0, 224 / 255.0)  # #F5ECE0 warm vanilla cream
    pink_col = (242 / 255.0, 170 / 255.0, 184 / 255.0)   # #F2AAB8 lush ear pink
    blush_col = (244 / 255.0, 146 / 255.0, 146 / 255.0)  # subtle cheek warmth

    def mix_col(c0, c1, a):
        return (c0[0] + (c1[0] - c0[0]) * a, c0[1] + (c1[1] - c0[1]) * a, c0[2] + (c1[2] - c0[2]) * a)

    def eval_color(x, y, z, ny):
        dorsal = smoothstep(-0.05, 0.22, y) * smoothstep(0.30, 0.90, z)
        col = mix_col(tan_col, tan_dark, dorsal * 0.14)

        # 1. Cream belly apron + crisp scalloped chest bib extending cleanly up to chin (zero exposed tan throat!)
        belly_d = math.sqrt((x / 0.212) ** 2 + ((z - 0.52) / 0.28) ** 2)
        if y < -0.05:
            belly_m = (1.0 - smoothstep(0.86, 1.00, belly_d)) * smoothstep(-0.04, -0.14, y)
            bib_m = (1.0 - smoothstep(0.15, 0.19, abs(x))) * smoothstep(0.62, 0.66, z) * (1.0 - smoothstep(0.88, 0.92, z)) * smoothstep(-0.12, -0.19, y)
            col = mix_col(col, cream_col, max(belly_m, bib_m))

        # 2. Broad soft-airbrushed cream muzzle & sweeping W-curved cheek mask
        cheek_lift = 0.055 * smoothstep(0.10, 0.28, abs(x))
        muzzle_d = math.sqrt((x / 0.335) ** 2 + ((z - (0.935 + cheek_lift)) / 0.105) ** 2)
        if y < 0.04:
            muzzle_m = (1.0 - smoothstep(0.84, 1.00, muzzle_d)) * smoothstep(0.04, -0.08, y)
            col = mix_col(col, cream_col, muzzle_m)

        # 2b. Soft airbrushed rosy cheek warmth visible in Front & 3/4 under outer eyes
        if y < -0.12 and 0.94 < z < 1.05:
            blush_d = math.sqrt(((abs(x) - 0.185) / 0.070) ** 2 + ((z - 0.992) / 0.044) ** 2)
            blush_m = (1.0 - smoothstep(0.12, 1.0, blush_d)) * smoothstep(-0.12, -0.20, y)
            col = mix_col(col, blush_col, blush_m * 0.46)

        # 3. Wide soft-domed Corgi forehead blaze
        if -0.42 < y < -0.10 and 0.96 < z < 1.28:
            blaze_d = math.sqrt((x / 0.072) ** 2 + ((z - 1.08) / 0.185) ** 2)
            blaze_m = (1.0 - smoothstep(0.72, 1.00, blaze_d)) * smoothstep(0.95, 1.00, z)
            col = mix_col(col, cream_col, blaze_m)

        # 4. Cream forearm socks (~40% up plump lower forearm, perpendicular, zero bicep bleed)
        arm_proj = (abs(x) - 0.24) * 0.74 + (0.71 - z) * 0.67
        arm_sock_m = smoothstep(0.19, 0.22, arm_proj) * smoothstep(0.30, 0.34, abs(x)) * (1.0 - smoothstep(0.60, 0.66, z))
        col = mix_col(col, cream_col, arm_sock_m)

        # 4b. Pink paw pads on palm underside
        if abs(x) > 0.47 and z < 0.46 and y < 0.06:
            pad_d = math.sqrt(((abs(x) - 0.53) / 0.045) ** 2 + ((y + 0.01) / 0.045) ** 2)
            pad_m = (1.0 - smoothstep(0.70, 1.0, pad_d)) * (1.0 - smoothstep(0.42, 0.45, z))
            col = mix_col(col, pink_col, pad_m)

        # 5. Crisp level horizontal leg bootie socks
        leg_sock_m = 1.0 - smoothstep(0.118, 0.134, z)
        col = mix_col(col, cream_col, leg_sock_m)

        # 6. Lush wide pastel pink inner ear pocket (strictly above head crown z > 1.28 -> zero forehead bleed!)
        if y < 0.02 and ny < -0.18 and 1.28 < z < 1.50 and 0.12 < abs(x) < 0.31:
            ax = abs(x) - 0.185
            az = z - 1.25
            lx = ax * math.cos(0.24) - az * math.sin(0.24)
            lz = ax * math.sin(0.24) + az * math.cos(0.24)
            if 0.02 < lz < 0.22:
                t_e = (lz - 0.02) / 0.20
                max_w = 0.082 * (1.10 - 0.40 * t_e)
                in_ear_m = (1.0 - smoothstep(max_w * 0.68, max_w * 0.88, abs(lx))) * smoothstep(0.02, 0.045, lz) * (1.0 - smoothstep(0.19, 0.22, lz))
                col = mix_col(col, pink_col, in_ear_m)

        # 7. Soft contact AO in stuffed-toy creases
        neck_ao = (1.0 - smoothstep(0.0, 0.055, abs(z - 0.835))) * smoothstep(-0.04, -0.22, y) * (1.0 - smoothstep(0.16, 0.26, abs(x)))
        bib_ao = (1.0 - smoothstep(0.0, 0.042, abs(z - (0.642 - 0.026 * abs(math.cos(x * 16.0)))))) * smoothstep(-0.14, -0.24, y) * (1.0 - smoothstep(0.14, 0.20, abs(x)))
        armpit_ao = (1.0 - smoothstep(0.0, 0.060, math.sqrt((abs(x) - 0.24) ** 2 + (z - 0.64) ** 2)))
        groin_ao = (1.0 - smoothstep(0.0, 0.075, abs(x))) * (1.0 - smoothstep(0.0, 0.055, abs(z - 0.20)))
        smile_ao = 0.0
        if y < -0.28 and 0.86 < z < 0.94 and abs(x) < 0.13:
            sm_z = 0.892 + 0.011 * math.cos(min(math.pi, abs(x) / 0.045 * math.pi)) + 0.028 * ((abs(x) / 0.125) ** 2)
            d_sm = abs(z - sm_z)
            if d_sm < 0.017:
                smile_ao = (1.0 - smoothstep(0.0, 0.017, d_sm)) * max(0.0, 1.0 - (abs(x) / 0.13) ** 2) * 0.30
        ao = min(0.32, neck_ao * 0.17 + bib_ao * 0.26 + armpit_ao * 0.12 + groin_ao * 0.14 + smile_ao)
        col = (col[0] * (1.0 - ao), col[1] * (1.0 - ao), col[2] * (1.0 - ao))

        # 8. Subtle short-pile fleece felt noise
        h = math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
        felt = ((h - math.floor(h)) - 0.5) * 0.020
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

    plush_mat = bpy.data.materials.new("BoPlushMat")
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
        p_bsdf.inputs["Sheen Weight"].default_value = 0.22
    if "Sheen Roughness" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Roughness"].default_value = 0.65
    if "Sheen Tint" in p_bsdf.inputs:
        p_bsdf.inputs["Sheen Tint"].default_value = (1.0, 0.92, 0.80, 1.0)
    p_tex = p_nodes.new("ShaderNodeTexImage")
    p_tex.image = img
    p_links.new(p_tex.outputs["Color"], p_bsdf.inputs["Base Color"])
    p_links.new(p_bsdf.outputs["BSDF"], p_out.inputs["Surface"])
    plush_obj.data.materials.clear()
    plush_obj.data.materials.append(plush_mat)


def add_facial_features(body_obj):
    """High-res 24x16 glossy liquid-black button eyes (zero pixel glitches!) + wide rounded-triangle nose."""
    eye_mat = bpy.data.materials.new("BoEyeMat")
    eye_mat.use_nodes = True
    e_bsdf = eye_mat.node_tree.nodes.get("Principled BSDF")
    e_bsdf.inputs["Base Color"].default_value = rgb_from_hex("#120F0E")
    e_bsdf.inputs["Roughness"].default_value = 0.06
    if "Coat Weight" in e_bsdf.inputs:
        e_bsdf.inputs["Coat Weight"].default_value = 1.0
    if "Coat Roughness" in e_bsdf.inputs:
        e_bsdf.inputs["Coat Roughness"].default_value = 0.03

    nose_mat = bpy.data.materials.new("BoNoseMat")
    nose_mat.use_nodes = True
    n_bsdf = nose_mat.node_tree.nodes.get("Principled BSDF")
    n_bsdf.inputs["Base Color"].default_value = rgb_from_hex("#46281B")
    n_bsdf.inputs["Roughness"].default_value = 0.22

    def min_ray_y(cx, cz, radius, fallback_y):
        best_y = None
        for dx in (-radius, 0.0, radius):
            for dz in (-radius, 0.0, radius):
                hit, loc, _norm, _idx = body_obj.ray_cast(Vector((cx + dx, -1.0, cz + dz)), Vector((0.0, 1.0, 0.0)))
                if hit and (best_y is None or loc.y < best_y):
                    best_y = loc.y
        return best_y if best_y is not None else fallback_y

    parts = []
    # Smooth 16x10 glossy vertical-oval button eyes cleanly seated (+0.014m -> zero fur clipping, bright in Side view!)
    for side in (1.0, -1.0):
        ex = side * 0.130
        ez = 1.055
        ey = min_ray_y(ex, ez, 0.025, -0.285) + 0.014
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1.0, location=(ex, ey, ez))
        eye = bpy.context.active_object
        eye.scale = (0.046, 0.034, 0.052)
        eye.rotation_euler = (0.0, 0.0, side * -0.14)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        eye.data.materials.append(eye_mat)
        for p in eye.data.polygons:
            p.use_smooth = True
        parts.append(eye)

    # Wide soft rounded-triangle plush nose
    nz = 0.962
    ny = min_ray_y(0.0, nz, 0.028, -0.370) + 0.004
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=1.0, location=(0.0, 0.0, 0.0))
    nose = bpy.context.active_object
    for v in nose.data.vertices:
        taper = 1.0 + 0.16 * v.co.z
        v.co = Vector((v.co.x * 0.062 * taper, v.co.y * 0.036 + ny, v.co.z * 0.042 + nz))
    nose.data.materials.append(nose_mat)
    for p in nose.data.polygons:
        p.use_smooth = True
    parts.append(nose)

    for part in parts:
        if not part.data.uv_layers:
            part.data.uv_layers.new(name="UVMap")
        uv_l = part.data.uv_layers.active.data
        for l in uv_l:
            l.uv = (0.5, 0.5)

    bpy.ops.object.select_all(action="DESELECT")
    body_obj.select_set(True)
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()
    return body_obj


def add_shape_keys(mesh_obj):
    mesh_obj.shape_key_add(name="Basis", from_mix=False)
    basis = mesh_obj.data.shape_keys.key_blocks["Basis"].data

    def make_key(name, fn):
        sk = mesh_obj.shape_key_add(name=name, from_mix=False)
        sk.value = 0.0
        for i, v in enumerate(basis):
            sk.data[i].co = fn(v.co.copy())

    def is_eye(co):
        return co.y < -0.22 and 1.01 < co.z < 1.16 and 0.06 < abs(co.x) < 0.20

    def is_muzzle(co):
        return co.y < -0.20 and 0.85 < co.z < 0.96 and abs(co.x) < 0.16

    make_key("blink", lambda co: Vector((co.x, co.y, 1.085 + (co.z - 1.085) * 0.15)) if is_eye(co) else co)
    make_key("eyes_x", lambda co: Vector((co.x * 0.92, co.y, 1.085 + (co.z - 1.085) * 0.45)) if is_eye(co) else co)
    make_key("eyes_happy", lambda co: Vector((co.x, co.y, co.z + 0.018 if co.z > 1.08 else co.z + 0.030)) if is_eye(co) else co)
    make_key("mouth_open", lambda co: Vector((co.x * 0.94, co.y + 0.012, co.z - 0.030)) if is_muzzle(co) else co)
    make_key("mouth_ouch", lambda co: Vector((co.x * 0.78, co.y + 0.015, co.z - 0.012)) if is_muzzle(co) else co)
    make_key("squash", lambda co: Vector((co.x * 1.10, co.y * 1.10, co.z * 0.86)))
    make_key("stretch", lambda co: Vector((co.x * 0.91, co.y * 0.91, co.z * 1.14)))
    mesh_obj.active_shape_key_index = 0


def bind_clean_weights(mesh_obj, arm_obj):
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.parent_set(type="ARMATURE_NAME")

    bone_segs = [(name, Vector(h), Vector(t)) for name, _p, h, t in CANONICAL_28_BONES if not name.startswith("reserved_")]
    vgroups = {b[0]: mesh_obj.vertex_groups[b[0]] for b in CANONICAL_28_BONES}

    def pt_seg_dist(p, a, b):
        ab = b - a
        l2 = ab.length_squared
        if l2 < 1e-8:
            return (p - a).length
        t = max(0.0, min(1.0, (p - a).dot(ab) / l2))
        return (p - (a + ab * t)).length

    for v in mesh_obj.data.vertices:
        p = v.co
        if p.z > 1.24 and abs(p.x) > 0.12:
            bname = "ear_r" if p.x > 0 else "ear_l"
            w_ear = smoothstep(1.24, 1.32, p.z)
            vgroups[bname].add([v.index], w_ear, "REPLACE")
            if w_ear < 1.0:
                vgroups["head"].add([v.index], 1.0 - w_ear, "REPLACE")
            continue
        if p.y > 0.21 and 0.30 < p.z < 0.52 and abs(p.x) < 0.12:
            vgroups["tail_01"].add([v.index], 0.65, "REPLACE")
            vgroups["tail_02"].add([v.index], 0.35, "REPLACE")
            continue

        dists = []
        for bname, a, b in bone_segs:
            if bname in ("ear_l", "ear_r", "tail_01", "tail_02"):
                continue
            d = pt_seg_dist(p, a, b)
            dists.append((d, bname))
        dists.sort(key=lambda x: x[0])
        top = dists[:3]
        raw_w = [(1.0 / ((d + 0.045) ** 3.2), bn) for d, bn in top]
        s = sum(w for w, _ in raw_w)
        for w, bn in raw_w:
            vgroups[bn].add([v.index], w / s, "REPLACE")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    clear_scene()
    arm_obj = create_armature()

    body_obj = build_connected_subd_body()
    head_parts = build_subd_head_and_ears()
    bib_obj = build_highres_chest_bib(body_obj)

    bpy.ops.object.select_all(action="DESELECT")
    body_obj.select_set(True)
    for hp in head_parts:
        hp.select_set(True)
    bib_obj.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()
    bo_mesh = bpy.context.active_object
    bo_mesh.name = "bo_mesh"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    paint_plush_albedo(bo_mesh)
    add_facial_features(bo_mesh)
    add_shape_keys(bo_mesh)
    bind_clean_weights(bo_mesh, arm_obj)

    tri_count = sum(max(0, len(p.vertices) - 2) for p in bo_mesh.data.polygons)
    z_min = min(v.co.z for v in bo_mesh.data.vertices)
    z_max = max(v.co.z for v in bo_mesh.data.vertices)
    print(f"[bo] connected-skin-subd tris={tri_count} z_range=[{z_min:.4f}, {z_max:.4f}] bones={len(arm_obj.data.bones)} keys={len(bo_mesh.data.shape_keys.key_blocks)}")

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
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
    print(f"[bo] Exported {GLB_PATH}")


if __name__ == "__main__":
    main()
