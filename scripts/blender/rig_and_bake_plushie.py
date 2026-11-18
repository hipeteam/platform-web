"""
Build a canonical 6-bone rigged + 11-clip animated .blend from an existing sculpted plushie GLB
(or a fallback procedural plushie if no GLB is provided).

Usage:
  blender --background --python scripts/blender/rig_and_bake_plushie.py -- \
    --input-glb public/assets/bonkimals/models/bo.glb \
    --output-blend scripts/blender/sources/bo.blend
"""
import argparse
import math
import os
import sys

import bpy  # type: ignore
from mathutils import Euler  # type: ignore

FPS = 30
REQUIRED_BONES = ["torso", "head", "left_arm", "right_arm", "left_foot", "right_foot"]
SECONDARY_BONES = ["ear_left", "ear_right", "tail"]
ALL_BONES = REQUIRED_BONES + SECONDARY_BONES


def parse_args(argv):
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--input-glb", default="")
    p.add_argument("--output-blend", required=True)
    return p.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_armature():
    arm_data = bpy.data.armatures.new("BonkimalRig")
    arm_obj = bpy.data.objects.new("Armature", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    bones_spec = {
        "torso": ((0.0, 0.35, 0.0), (0.0, 0.72, 0.0), None),
        "head": ((0.0, 0.72, 0.0), (0.0, 1.38, 0.0), "torso"),
        "left_arm": ((-0.32, 0.62, 0.0), (-0.54, 0.40, 0.05), "torso"),
        "right_arm": ((0.32, 0.62, 0.0), (0.54, 0.40, 0.05), "torso"),
        "left_foot": ((-0.18, 0.28, 0.0), (-0.18, 0.02, 0.08), "torso"),
        "right_foot": ((0.18, 0.28, 0.0), (0.18, 0.02, 0.08), "torso"),
        "ear_left": ((-0.20, 1.30, 0.0), (-0.30, 1.62, -0.04), "head"),
        "ear_right": ((0.20, 1.30, 0.0), (0.30, 1.62, -0.04), "head"),
        "tail": ((0.0, 0.42, -0.26), (0.0, 0.50, -0.52), "torso"),
    }

    eb = arm_data.edit_bones
    created = {}
    for name in ALL_BONES:
        head_co, tail_co, parent_name = bones_spec[name]
        b = eb.new(name)
        b.head = head_co
        b.tail = tail_co
        if parent_name:
            b.parent = created[parent_name]
        created[name] = b

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def assign_weights_to_mesh(mesh_obj, arm_obj):
    # Ensure vertex groups exist in canonical order + secondary bones
    for bname in ALL_BONES:
        if bname not in mesh_obj.vertex_groups:
            mesh_obj.vertex_groups.new(name=bname)

    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    name_lower = mesh_obj.name.lower()
    is_face_part = any(k in name_lower for k in ("eye", "snout", "blush", "mouth", "ear"))

    verts = mesh_obj.data.vertices
    if is_face_part:
        vg = mesh_obj.vertex_groups["head"]
        vg.add([v.index for v in verts], 1.0, "REPLACE")
        return

    # Body mesh: assign smooth distance-blended weights in +Y up coordinates
    for v in verts:
        co = mesh_obj.matrix_world @ v.co
        x, y, z = co.x, co.y, co.z
        weights = {b: 0.0 for b in ALL_BONES}

        # Neck blend (y in 0.66..0.80)
        head_w = max(0.0, min(1.0, (y - 0.66) / 0.14))
        # Ears (upper outer tips y > 1.24, |x| > 0.12)
        ear_y = max(0.0, min(1.0, (y - 1.24) / 0.18))
        ear_l_w = head_w * ear_y * max(0.0, min(1.0, (-x - 0.12) / 0.12))
        ear_r_w = head_w * ear_y * max(0.0, min(1.0, (x - 0.12) / 0.12))
        head_w = max(0.0, head_w - ear_l_w - ear_r_w)
        # Tail (rear lower bulge z < -0.28, y in 0.24..0.68)
        tail_z = max(0.0, min(1.0, (-z - 0.28) / 0.14))
        tail_y = 1.0 if (0.28 <= y <= 0.60) else max(0.0, min(1.0, 1.0 - abs(y - 0.44) / 0.22))
        tail_w = tail_z * tail_y
        # Feet blend (y in 0.22..0.34)
        foot_w = max(0.0, min(1.0, (0.34 - y) / 0.12))
        l_foot_w = foot_w * max(0.0, min(1.0, (-x - 0.02) / 0.08))
        r_foot_w = foot_w * max(0.0, min(1.0, (x - 0.02) / 0.08))
        # Arms blend (y in 0.30..0.72, |x| in 0.22..0.36)
        arm_y_w = 1.0 if (0.34 <= y <= 0.68) else max(0.0, min(1.0, 1.0 - abs(y - 0.51) / 0.24))
        l_arm_w = arm_y_w * max(0.0, min(1.0, (-x - 0.22) / 0.14))
        r_arm_w = arm_y_w * max(0.0, min(1.0, (x - 0.22) / 0.14))

        limb_sum = head_w + ear_l_w + ear_r_w + tail_w + l_foot_w + r_foot_w + l_arm_w + r_arm_w
        torso_w = max(0.0, 1.0 - limb_sum)
        total = torso_w + limb_sum
        if total <= 1e-6:
            weights["torso"] = 1.0
        else:
            weights["torso"] = torso_w / total
            weights["head"] = head_w / total
            weights["ear_left"] = ear_l_w / total
            weights["ear_right"] = ear_r_w / total
            weights["tail"] = tail_w / total
            weights["left_foot"] = l_foot_w / total
            weights["right_foot"] = r_foot_w / total
            weights["left_arm"] = l_arm_w / total
            weights["right_arm"] = r_arm_w / total

        for bname, w in weights.items():
            if w > 0.001:
                mesh_obj.vertex_groups[bname].add([v.index], w, "REPLACE")


def set_bone_rot(arm_obj, bone_name, frame, rx_deg=0.0, ry_deg=0.0, rz_deg=0.0):
    pb = arm_obj.pose.bones[bone_name]
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = Euler(
        (math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg)), "XYZ"
    ).to_quaternion()
    pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)


def build_clip(arm_obj, name, duration_frames, pose_fn):
    action = bpy.data.actions.new(name=name)
    action.use_fake_user = True
    arm_obj.animation_data.action = action

    # Reset all bones before keyframing
    for bname in ALL_BONES:
        pb = arm_obj.pose.bones[bname]
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)

    pose_fn(arm_obj, duration_frames)
    action.frame_range = (1, duration_frames)
    return action


def pose_idle(arm, n, sid=""):
    bob = 4.0 if sid == "mochi" else 2.0
    arm_spread = 14.0 if sid == "bep" else 6.0
    for f, s in [(1, 0.0), (n // 2, 1.0), (n, 0.0)]:
        set_bone_rot(arm, "torso", f, rx_deg=bob * s)
        set_bone_rot(arm, "head", f, rx_deg=-3.0 * s, rz_deg=(4.0 if sid == "miu" else 2.0) * s)
        set_bone_rot(arm, "left_arm", f, rz_deg=arm_spread + 4.0 * s)
        set_bone_rot(arm, "right_arm", f, rz_deg=-arm_spread - 4.0 * s)
        set_bone_rot(arm, "left_foot", f, rx_deg=0.0)
        set_bone_rot(arm, "right_foot", f, rx_deg=0.0)
        set_bone_rot(arm, "ear_left", f, rx_deg=-6.0 * s, rz_deg=5.0 * s)
        set_bone_rot(arm, "ear_right", f, rx_deg=-6.0 * s, rz_deg=-5.0 * s)
        set_bone_rot(arm, "tail", f, ry_deg=12.0 * (s - 0.5))


def pose_walk(arm, n, sid=""):
    q = n // 4
    waddle = 8.0 if sid in ("bep", "bu") else 5.0
    stride = 40.0 if sid == "mochi" else 32.0
    for f, s in [(1, 0), (q, 1), (2 * q, 0), (3 * q, -1), (n, 0)]:
        set_bone_rot(arm, "torso", f, rz_deg=waddle * s, rx_deg=4.0)
        set_bone_rot(arm, "head", f, rz_deg=-3.0 * s)
        set_bone_rot(arm, "left_arm", f, rx_deg=28.0 * s)
        set_bone_rot(arm, "right_arm", f, rx_deg=-28.0 * s)
        set_bone_rot(arm, "left_foot", f, rx_deg=-stride * s)
        set_bone_rot(arm, "right_foot", f, rx_deg=stride * s)
        set_bone_rot(arm, "ear_left", f, rx_deg=8.0 * abs(s), rz_deg=6.0 * s)
        set_bone_rot(arm, "ear_right", f, rx_deg=8.0 * abs(s), rz_deg=6.0 * s)
        set_bone_rot(arm, "tail", f, ry_deg=18.0 * s)


def pose_run(arm, n, sid=""):
    q = n // 4
    lean = 18.0 if sid in ("miu", "bo") else 14.0
    for f, s in [(1, 0), (q, 1), (2 * q, 0), (3 * q, -1), (n, 0)]:
        set_bone_rot(arm, "torso", f, rz_deg=8.0 * s, rx_deg=lean)
        set_bone_rot(arm, "head", f, rx_deg=-8.0, rz_deg=-4.0 * s)
        set_bone_rot(arm, "left_arm", f, rx_deg=48.0 * s, rz_deg=(18.0 if sid == "bep" else 0.0))
        set_bone_rot(arm, "right_arm", f, rx_deg=-48.0 * s, rz_deg=(-18.0 if sid == "bep" else 0.0))
        set_bone_rot(arm, "left_foot", f, rx_deg=-48.0 * s)
        set_bone_rot(arm, "right_foot", f, rx_deg=48.0 * s)
        set_bone_rot(arm, "ear_left", f, rx_deg=22.0, rz_deg=10.0 * s)
        set_bone_rot(arm, "ear_right", f, rx_deg=22.0, rz_deg=10.0 * s)
        set_bone_rot(arm, "tail", f, ry_deg=26.0 * s, rx_deg=12.0)


def pose_jump(arm, n, sid=""):
    tuck = 38.0 if sid == "mochi" else 25.0
    for f, t in [(1, 0.0), (n // 2, 1.0), (n, 0.0)]:
        set_bone_rot(arm, "torso", f, rx_deg=-10.0 * t)
        set_bone_rot(arm, "head", f, rx_deg=-8.0 * t)
        set_bone_rot(arm, "left_arm", f, rz_deg=-45.0 * t, rx_deg=-20.0 * t)
        set_bone_rot(arm, "right_arm", f, rz_deg=45.0 * t, rx_deg=-20.0 * t)
        set_bone_rot(arm, "left_foot", f, rx_deg=tuck * t)
        set_bone_rot(arm, "right_foot", f, rx_deg=tuck * t)


def pose_slap(arm, n, sid=""):
    for f, swing in [(1, -30.0), (n // 2, 75.0), (n, 0.0)]:
        set_bone_rot(arm, "torso", f, ry_deg=swing * 0.4, rx_deg=8.0)
        set_bone_rot(arm, "head", f, ry_deg=-swing * 0.2)
        set_bone_rot(arm, "right_arm", f, rx_deg=-swing, rz_deg=-25.0)
        set_bone_rot(arm, "left_arm", f, rx_deg=(-swing * 0.8 if sid == "bep" else 15.0))
        set_bone_rot(arm, "left_foot", f, rx_deg=0.0)
        set_bone_rot(arm, "right_foot", f, rx_deg=0.0)


def pose_grab(arm, n):
    for f, k in [(1, 0.3), (n // 2, 1.0), (n, 0.9)]:
        set_bone_rot(arm, "torso", f, rx_deg=12.0 * k)
        set_bone_rot(arm, "head", f, rx_deg=-5.0 * k)
        set_bone_rot(arm, "left_arm", f, rx_deg=-65.0 * k, ry_deg=18.0 * k)
        set_bone_rot(arm, "right_arm", f, rx_deg=-65.0 * k, ry_deg=-18.0 * k)
        set_bone_rot(arm, "left_foot", f, rx_deg=0.0)
        set_bone_rot(arm, "right_foot", f, rx_deg=0.0)


def pose_stunned(arm, n):
    q = n // 4
    for f, s in [(1, 0), (q, 1), (2 * q, 0), (3 * q, -1), (n, 0)]:
        set_bone_rot(arm, "torso", f, rz_deg=14.0 * s, rx_deg=6.0)
        set_bone_rot(arm, "head", f, rz_deg=-18.0 * s, rx_deg=12.0)
        set_bone_rot(arm, "left_arm", f, rz_deg=25.0 + 15.0 * s)
        set_bone_rot(arm, "right_arm", f, rz_deg=-25.0 + 15.0 * s)
        set_bone_rot(arm, "left_foot", f, rz_deg=8.0 * s)
        set_bone_rot(arm, "right_foot", f, rz_deg=-8.0 * s)


def pose_celebrate(arm, n):
    for f, k in [(1, 0.0), (n // 2, 1.0), (n, 0.0)]:
        set_bone_rot(arm, "torso", f, rx_deg=-8.0 * k)
        set_bone_rot(arm, "head", f, rx_deg=-12.0 * k, rz_deg=8.0 * (k - 0.5))
        set_bone_rot(arm, "left_arm", f, rz_deg=-75.0 * k, rx_deg=-25.0 * k)
        set_bone_rot(arm, "right_arm", f, rz_deg=75.0 * k, rx_deg=-25.0 * k)
        set_bone_rot(arm, "left_foot", f, rx_deg=15.0 * k)
        set_bone_rot(arm, "right_foot", f, rx_deg=-15.0 * k)


def pose_skill(arm, n):
    for f, k in [(1, 0.0), (n // 3, 1.0), (n, 0.0)]:
        set_bone_rot(arm, "torso", f, rx_deg=22.0 * k)
        set_bone_rot(arm, "head", f, rx_deg=-15.0 * k)
        set_bone_rot(arm, "left_arm", f, rx_deg=-55.0 * k, rz_deg=-20.0 * k)
        set_bone_rot(arm, "right_arm", f, rx_deg=-55.0 * k, rz_deg=20.0 * k)
        set_bone_rot(arm, "left_foot", f, rx_deg=20.0 * k)
        set_bone_rot(arm, "right_foot", f, rx_deg=20.0 * k)


def pose_ledge_hang(arm, n):
    for f, s in [(1, 0.0), (n // 2, 1.0), (n, 0.0)]:
        set_bone_rot(arm, "torso", f, rx_deg=10.0, rz_deg=4.0 * s)
        set_bone_rot(arm, "head", f, rx_deg=-15.0)
        set_bone_rot(arm, "left_arm", f, rx_deg=-130.0)
        set_bone_rot(arm, "right_arm", f, rx_deg=-130.0)
        set_bone_rot(arm, "left_foot", f, rx_deg=18.0 * s)
        set_bone_rot(arm, "right_foot", f, rx_deg=-18.0 * s)


def pose_ledge_climb(arm, n):
    for f, k in [(1, 0.0), (n // 2, 0.6), (n, 1.0)]:
        set_bone_rot(arm, "torso", f, rx_deg=35.0 * (1.0 - k))
        set_bone_rot(arm, "head", f, rx_deg=-12.0 * (1.0 - k))
        set_bone_rot(arm, "left_arm", f, rx_deg=-120.0 * (1.0 - k))
        set_bone_rot(arm, "right_arm", f, rx_deg=-120.0 * (1.0 - k))
        set_bone_rot(arm, "left_foot", f, rx_deg=-35.0 * k)
        set_bone_rot(arm, "right_foot", f, rx_deg=-35.0 * k)


def main():
    args = parse_args(sys.argv)
    clear_scene()
    bpy.context.scene.render.fps = FPS

    if args.input_glb and os.path.exists(args.input_glb):
        bpy.ops.import_scene.gltf(filepath=args.input_glb)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.45, location=(0, 0.65, 0))
        bpy.context.active_object.name = "Body"

    # Collect imported meshes; make single-user & apply rotation/scale while preserving eye origins
    bpy.ops.object.select_all(action="DESELECT")
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    for m in meshes:
        if m.data.users > 1:
            m.data = m.data.copy()
        bpy.context.view_layer.objects.active = m
        m.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        m.select_set(False)

    arm_obj = create_armature()
    for m in meshes:
        assign_weights_to_mesh(m, arm_obj)

    if not arm_obj.animation_data:
        arm_obj.animation_data_create()

    sid = os.path.splitext(os.path.basename(args.input_glb or args.output_blend))[0]
    clips = [
        ("idle", 30, lambda a, n: pose_idle(a, n, sid)),
        ("walk", 24, lambda a, n: pose_walk(a, n, sid)),
        ("run", 16, lambda a, n: pose_run(a, n, sid)),
        ("jump", 20, lambda a, n: pose_jump(a, n, sid)),
        ("slap", 16, lambda a, n: pose_slap(a, n, sid)),
        ("grab", 20, pose_grab),
        ("stunned", 24, pose_stunned),
        ("celebrate", 30, pose_celebrate),
        ("skill", 20, pose_skill),
        ("ledge_hang", 24, pose_ledge_hang),
        ("ledge_climb", 20, pose_ledge_climb),
    ]
    for cname, frames, fn in clips:
        build_clip(arm_obj, cname, frames, fn)
    arm_obj.animation_data.action = None

    os.makedirs(os.path.dirname(os.path.abspath(args.output_blend)), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=args.output_blend)
    print("Saved blend:", args.output_blend)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
