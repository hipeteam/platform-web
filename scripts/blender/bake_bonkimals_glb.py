"""
Bonkimals Wave-5 Headless Blender & Blender-MCP Pipeline Script.

Matches the shared 28-bone Active Ragdoll contract between:
  - C:/laragon/www/platform-api/games/bonkimals/bm-sim (12 Tier-1 gameplay bones + 30fps anim/*.bin)
  - C:/laragon/www/platform-web/src/features/bonkimals (PlushieRigV2 + 7 shape keys + 28 bones)

Usage:
  blender --background --python scripts/blender/bake_bonkimals_glb.py -- \
    --input scripts/blender/sources/bo.blend \
    --output public/assets/bonkimals/models/bo.glb \
    --anim-dir public/assets/bonkimals/anim \
    --api-anim-dir ../platform-api/games/bonkimals/maps/anim
"""
import argparse
import json
import os
import struct
import sys

FPS = 30

# Exact Tier-1 Server-Authoritative Gameplay Bones (indices 0..=11)
TIER1_BONES = [
    "pelvis",
    "spine",
    "chest",
    "head",
    "upper_arm_l",
    "forearm_l",
    "upper_arm_r",
    "forearm_r",
    "thigh_l",
    "shin_l",
    "thigh_r",
    "shin_r",
]

# Tier-2 Cosmetic Spring Bones & Attachment Sockets (indices 12..=27)
TIER2_BONES = [
    "fx_ear_l",
    "fx_ear_r",
    "fx_tail_1",
    "fx_tail_2",
    "fx_cheek_l",
    "fx_cheek_r",
    "fx_belly",
    "socket_head",
    "socket_eyes",
    "socket_neck",
    "socket_back",
    "socket_hand_l",
    "socket_hand_r",
    "fx_foot_l",
    "fx_foot_r",
    "fx_species_crown",
]

ALL_BONES = TIER1_BONES + TIER2_BONES

# Canonical 28-bone physics rig order matching bm_protocol::RIG_BONE_NAMES (0..=27)
GAMEPLAY_28_BONES = [
    "pelvis",      # 0
    "spine_01",    # 1
    "spine_02",    # 2
    "spine_03",    # 3
    "neck",        # 4
    "head",        # 5
    "clavicle_l",  # 6
    "upper_arm_l", # 7
    "forearm_l",   # 8
    "hand_l",      # 9
    "clavicle_r",  # 10
    "upper_arm_r", # 11
    "forearm_r",   # 12
    "hand_r",      # 13
    "thigh_l",     # 14
    "shin_l",      # 15
    "foot_l",      # 16
    "toe_l",       # 17
    "thigh_r",     # 18
    "shin_r",      # 19
    "foot_r",      # 20
    "toe_r",       # 21
    "tail_01",     # 22
    "tail_02",     # 23
    "ear_l",       # 24
    "ear_r",       # 25
    "reserved_26", # 26
    "reserved_27", # 27
]

BONE_PARENTS = {
    "pelvis": None,
    "spine": "pelvis",
    "chest": "spine",
    "head": "chest",
    "upper_arm_l": "chest",
    "forearm_l": "upper_arm_l",
    "upper_arm_r": "chest",
    "forearm_r": "upper_arm_r",
    "thigh_l": "pelvis",
    "shin_l": "thigh_l",
    "thigh_r": "pelvis",
    "shin_r": "thigh_r",
    "fx_ear_l": "head",
    "fx_ear_r": "head",
    "fx_tail_1": "pelvis",
    "fx_tail_2": "fx_tail_1",
    "fx_cheek_l": "head",
    "fx_cheek_r": "head",
    "fx_belly": "spine",
    "socket_head": "head",
    "socket_eyes": "head",
    "socket_neck": "chest",
    "socket_back": "chest",
    "socket_hand_l": "forearm_l",
    "socket_hand_r": "forearm_r",
    "fx_foot_l": "shin_l",
    "fx_foot_r": "shin_r",
    "fx_species_crown": "head",
}

REQUIRED_SHAPE_KEYS = [
    "blink",
    "eyes_x",
    "eyes_happy",
    "mouth_open",
    "mouth_ouch",
    "squash",
    "stretch",
]

REQUIRED_CLIPS = [
    "idle", "idle_bored", "walk", "run", "sprint", "jump_start", "jump_air", "land",
    "punch_l", "punch_r", "charge_punch", "headbutt", "kick", "dropkick",
    "grab_reach_l", "grab_reach_r", "carry_overhead", "throw", "hang", "climb",
    "stunned_loop", "ko_sleep", "get_up_front", "get_up_back", "wake_up_other", "ghost_float",
    "celebrate_1", "celebrate_2", "celebrate_3",
    "emote_1", "emote_2", "emote_3", "emote_4", "emote_5", "emote_6",
    "skill_bo", "skill_miu", "skill_mochi", "skill_bep", "skill_com", "skill_bong", "skill_hatde", "skill_bu",
    "skill_bang", "skill_suong", "skill_gai", "skill_bot", "skill_li", "skill_mai",
]

LOD0_MIN_TRIS = 3500
LOD0_MAX_TRIS = 5500
LOD1_MAX_TRIS = 1500


def parse_args(argv):
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser(description="Bonkimals Wave-5 Blender GLB + Pose-Table Baker")
    p.add_argument("--input", required=True, help="Input .blend file")
    p.add_argument("--output", required=True, help="Output LOD0 .glb path")
    p.add_argument("--lod1-output", default="", help="Optional LOD1 .glb path (<= 1500 tris)")
    p.add_argument("--anim-dir", default="", help="Optional web anim/*.bin output directory")
    p.add_argument("--api-anim-dir", default="", help="Optional bm-sim maps/anim/*.bin mirror directory")
    p.add_argument("--validate-only", action="store_true", help="Validate hierarchy/shape keys/clips/budgets without writing")
    return p.parse_args(argv)


def validate_armature(arm):
    bones = arm.data.bones
    names = {b.name for b in bones}
    is_chibi_23 = "spine" in names and "spine_01" not in names
    chibi_tier2 = [
        "fx_ear_l", "fx_ear_r", "fx_tail_1", "fx_tail_2", "fx_belly",
        "socket_head", "socket_eyes", "socket_neck", "socket_back",
        "socket_hand_l", "socket_hand_r",
    ]
    required = TIER1_BONES + chibi_tier2 if is_chibi_23 else ALL_BONES
    missing = [b for b in required if b not in names]
    if missing:
        raise ValueError(f"Missing required bones ({len(missing)}): {', '.join(missing)}")

    for bname in required:
        expected_parent = BONE_PARENTS.get(bname)
        b = bones[bname]
        actual_parent = b.parent.name if b.parent else None
        if actual_parent != expected_parent:
            raise ValueError(f"Bone '{bname}' parent is '{actual_parent}', expected '{expected_parent}'")
    print(f"OK {len(required)}-bone hierarchy verified ({len(TIER1_BONES)} Tier-1 + {len(required) - len(TIER1_BONES)} Tier-2)")


def validate_meshes(bpy, is_lod1=False):
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise ValueError("No mesh objects found in scene")

    total_tris = 0
    for obj in meshes:
        mesh = obj.data
        if not mesh.uv_layers:
            raise ValueError(f"Mesh '{obj.name}' has no UVMap (TEXCOORD_0 required)")

        mesh.calc_loop_triangles()
        total_tris += len(mesh.loop_triangles)

        # Verify shape keys on main character meshes
        if obj.vertex_groups:
            keys = set(mesh.shape_keys.key_blocks.keys()) if mesh.shape_keys else set()
            missing_sk = [sk for sk in REQUIRED_SHAPE_KEYS if sk not in keys]
            if missing_sk:
                raise ValueError(f"Mesh '{obj.name}' missing shape keys: {', '.join(missing_sk)}")

    if not is_lod1:
        if not (LOD0_MIN_TRIS <= total_tris <= LOD0_MAX_TRIS):
            raise ValueError(f"LOD0 triangle count {total_tris} outside budget [{LOD0_MIN_TRIS}, {LOD0_MAX_TRIS}]")
        print(f"OK LOD0 topology budget: {total_tris} tris")
    else:
        if total_tris > LOD1_MAX_TRIS:
            raise ValueError(f"LOD1 triangle count {total_tris} exceeds max {LOD1_MAX_TRIS}")
        print(f"OK LOD1 topology budget: {total_tris} tris")
    return total_tris


def push_actions_to_nla(arm, bpy):
    if not arm.animation_data:
        arm.animation_data_create()
    for track in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(track)
    arm.animation_data.action = None

    pushed = []
    for action in bpy.data.actions:
        if action.name not in REQUIRED_CLIPS and not action.name.startswith("emote_"):
            continue
        track = arm.animation_data.nla_tracks.new()
        track.name = action.name
        start = int(round(action.frame_range[0]))
        strip = track.strips.new(action.name, start, action)
        strip.name = action.name
        pushed.append(action.name)
    return pushed


def export_tier1_pose_tables(arm, bpy, anim_dirs):
    """
    Samples the 12 Tier-1 gameplay bone local quaternions at 30fps into deterministic
    [u32 frame_count, u32 fps=30, u32 bone_count=12] + [f32; 4] little-endian XYZW binaries.
    """
    if not anim_dirs:
        return

    scene = bpy.context.scene
    scene.render.fps = FPS
    manifest = {
        "format": "bm-pose-table-v1",
        "endianness": "little",
        "header": ["frame_count:u32", "fps:u32", "bone_count:u32"],
        "headerBytes": 12,
        "quaternionOrder": "xyzw",
        "quaternionType": "f32[4]",
        "fps": FPS,
        "boneCount": len(TIER1_BONES),
        "bones": TIER1_BONES,
        "clips": {},
    }

    for clip_name in REQUIRED_CLIPS:
        action = next((a for a in bpy.data.actions if a.name == clip_name), None)
        if not action:
            continue
        arm.animation_data.action = action
        f_start = int(round(action.frame_range[0]))
        f_end = int(round(action.frame_range[1]))
        frame_count = max(1, f_end - f_start + 1)

        buf = bytearray(struct.pack("<III", frame_count, FPS, len(TIER1_BONES)))
        for f in range(f_start, f_end + 1):
            scene.frame_set(f)
            bpy.context.view_layer.update()
            for bname in TIER1_BONES:
                pb = arm.pose.bones[bname]
                q = pb.matrix_basis.to_quaternion().normalized()
                # glTF / nalgebra order: [x, y, z, w]
                buf.extend(struct.pack("<ffff", q.x, q.y, q.z, q.w))

        for d in anim_dirs:
            os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, f"{clip_name}.bin"), "wb") as fp:
                fp.write(buf)

        manifest["clips"][clip_name] = {
            "file": f"{clip_name}.bin",
            "frames": frame_count,
            "fps": FPS,
            "durationSec": round(frame_count / FPS, 4),
            "bytes": len(buf),
        }

    arm.animation_data.action = None
    manifest_bytes = (json.dumps(manifest, indent=2) + "\n").encode("utf-8")
    for d in anim_dirs:
        with open(os.path.join(d, "manifest.json"), "wb") as fp:
            fp.write(manifest_bytes)
    print(f"Exported {len(manifest['clips'])} Tier-1 pose tables to {', '.join(anim_dirs)}")


def main():
    args = parse_args(sys.argv)
    try:
        import bpy  # type: ignore
    except Exception as exc:
        print("ERROR: Blender Python (bpy) unavailable; run inside Blender or use build_rigged_bonkimals_assets.mjs:", exc)
        return 2

    bpy.ops.wm.open_mainfile(filepath=args.input)
    arm = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    if not arm:
        print("ERROR: No Armature found")
        return 1

    try:
        validate_armature(arm)
        validate_meshes(bpy, is_lod1=False)
    except ValueError as err:
        print("ERROR:", err)
        return 1

    actions = {a.name for a in bpy.data.actions}
    missing_clips = [c for c in REQUIRED_CLIPS if c not in actions]
    if missing_clips:
        print(f"WARN: missing clips ({len(missing_clips)}):", ", ".join(missing_clips))
    else:
        print(f"OK all {len(REQUIRED_CLIPS)} canonical 30fps clips present")

    if args.validate_only:
        return 0

    bpy.context.scene.render.fps = FPS
    pushed = push_actions_to_nla(arm, bpy)
    print(f"NLA tracks pushed: {len(pushed)}")

    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=args.output,
        export_format="GLB",
        use_selection=False,
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_frame_range=True,
        export_force_sampling=True,
        export_nla_strips=True,
        export_morph=True,
        export_morph_normal=True,
        export_skins=True,
        export_def_bones=False,  # Preserve all 28 bones including Tier-2 socket_* leaf nodes
    )
    print("Exported LOD0:", args.output)

    anim_dirs = [d for d in (args.anim_dir, args.api_anim_dir) if d]
    export_tier1_pose_tables(arm, bpy, anim_dirs)

    if args.lod1_output:
        for obj in bpy.data.objects:
            if obj.type == "MESH":
                dec = obj.modifiers.new(name="LOD1Decimate", type="DECIMATE")
                dec.ratio = 0.28
        bpy.ops.export_scene.gltf(
            filepath=args.lod1_output,
            export_format="GLB",
            use_selection=False,
            export_yup=True,
            export_apply=True,
            export_animations=True,
            export_force_sampling=True,
            export_nla_strips=True,
            export_morph=True,
            export_skins=True,
            export_def_bones=False,
        )
        print("Exported LOD1:", args.lod1_output)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
