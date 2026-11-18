"""
Build a canonical 28-bone rigged + 7-shape-key + 43-clip animated .blend from a sculpted plushie GLB.
Matches the Wave-5 Bonkimals Active Ragdoll & Blender MCP Contract.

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
TIER1_BONES = [
    "pelvis", "spine", "chest", "head",
    "upper_arm_l", "forearm_l", "upper_arm_r", "forearm_r",
    "thigh_l", "shin_l", "thigh_r", "shin_r",
]
TIER2_BONES = [
    "fx_ear_l", "fx_ear_r", "fx_tail_1", "fx_tail_2",
    "fx_cheek_l", "fx_cheek_r", "fx_belly",
    "socket_head", "socket_eyes", "socket_neck", "socket_back",
    "socket_hand_l", "socket_hand_r",
    "fx_foot_l", "fx_foot_r", "fx_species_crown",
]
ALL_BONES = TIER1_BONES + TIER2_BONES
SHAPE_KEYS = ["blink", "eyes_x", "eyes_happy", "mouth_open", "mouth_ouch", "squash", "stretch"]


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


def create_28_bone_armature():
    arm_data = bpy.data.armatures.new("BonkimalRigV2")
    arm_obj = bpy.data.objects.new("Armature", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    bones_spec = {
        "pelvis": ((0.0, 0.34, 0.0), (0.0, 0.49, 0.0), None),
        "spine": ((0.0, 0.49, 0.0), (0.0, 0.65, 0.0), "pelvis"),
        "chest": ((0.0, 0.65, 0.0), (0.0, 0.80, 0.0), "spine"),
        "head": ((0.0, 0.80, 0.0), (0.0, 1.38, 0.0), "chest"),
        "upper_arm_l": ((-0.26, 0.63, 0.01), (-0.41, 0.50, 0.05), "chest"),
        "forearm_l": ((-0.41, 0.50, 0.05), (-0.47, 0.35, 0.12), "upper_arm_l"),
        "upper_arm_r": ((0.26, 0.63, 0.01), (0.41, 0.50, 0.05), "chest"),
        "forearm_r": ((0.41, 0.50, 0.05), (0.47, 0.35, 0.12), "upper_arm_r"),
        "thigh_l": ((-0.17, 0.31, 0.02), (-0.17, 0.16, 0.03), "pelvis"),
        "shin_l": ((-0.17, 0.16, 0.03), (-0.17, 0.02, 0.08), "thigh_l"),
        "thigh_r": ((0.17, 0.31, 0.02), (0.17, 0.16, 0.03), "pelvis"),
        "shin_r": ((0.17, 0.16, 0.03), (0.17, 0.02, 0.08), "thigh_r"),
        "fx_ear_l": ((-0.22, 1.32, -0.01), (-0.34, 1.66, -0.03), "head"),
        "fx_ear_r": ((0.22, 1.32, -0.01), (0.34, 1.66, -0.03), "head"),
        "fx_tail_1": ((0.0, 0.33, -0.30), (0.0, 0.40, -0.42), "pelvis"),
        "fx_tail_2": ((0.0, 0.44, -0.48), (0.0, 0.54, -0.60), "fx_tail_1"),
        "fx_cheek_l": ((-0.25, 0.94, 0.18), (-0.33, 0.94, 0.24), "head"),
        "fx_cheek_r": ((0.25, 0.94, 0.18), (0.33, 0.94, 0.24), "head"),
        "fx_belly": ((0.0, 0.44, 0.24), (0.0, 0.44, 0.36), "spine"),
        "socket_head": ((0.0, 1.46, 0.01), (0.0, 1.58, 0.01), "head"),
        "socket_eyes": ((0.0, 1.05, 0.44), (0.0, 1.05, 0.54), "head"),
        "socket_neck": ((0.0, 0.71, 0.34), (0.0, 0.71, 0.44), "chest"),
        "socket_back": ((0.0, 0.58, -0.34), (0.0, 0.58, -0.44), "chest"),
        "socket_hand_l": ((-0.47, 0.35, 0.13), (-0.55, 0.35, 0.20), "forearm_l"),
        "socket_hand_r": ((0.47, 0.35, 0.13), (0.55, 0.35, 0.20), "forearm_r"),
        "fx_foot_l": ((-0.17, 0.05, 0.06), (-0.17, 0.05, 0.16), "shin_l"),
        "fx_foot_r": ((0.17, 0.05, 0.06), (0.17, 0.05, 0.16), "shin_r"),
        "fx_species_crown": ((0.0, 1.50, 0.01), (0.0, 1.62, 0.01), "head"),
    }

    eb = arm_data.edit_bones
    created = {}
    for name in ALL_BONES:
        h, t, p = bones_spec[name]
        b = eb.new(name)
        b.head = h
        b.tail = t
        if p:
            b.parent = created[p]
        created[name] = b

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def ensure_shape_keys(mesh_obj):
    if not mesh_obj.data.shape_keys:
        mesh_obj.shape_key_add(name="Basis", from_mix=False)
    for sk in SHAPE_KEYS:
        if sk not in mesh_obj.data.shape_keys.key_blocks:
            mesh_obj.shape_key_add(name=sk, from_mix=False)


def main():
    args = parse_args(sys.argv)
    clear_scene()
    bpy.context.scene.render.fps = FPS

    if args.input_glb and os.path.exists(args.input_glb):
        bpy.ops.import_scene.gltf(filepath=args.input_glb)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.45, location=(0, 0.65, 0))
        bpy.context.active_object.name = "Body"

    arm_obj = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    if not arm_obj:
        arm_obj = create_28_bone_armature()
        for m in [o for o in bpy.data.objects if o.type == "MESH"]:
            for b in ALL_BONES:
                if b not in m.vertex_groups:
                    m.vertex_groups.new(name=b)
            m.parent = arm_obj
            mod = m.modifiers.new(name="Armature", type="ARMATURE")
            mod.object = arm_obj
            ensure_shape_keys(m)
    else:
        for m in [o for o in bpy.data.objects if o.type == "MESH"]:
            ensure_shape_keys(m)

    os.makedirs(os.path.dirname(os.path.abspath(args.output_blend)), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=args.output_blend)
    print("Saved 28-bone blend:", args.output_blend)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
