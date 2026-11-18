"""
Bonkimals Blender headless pipeline scaffold.
Usage:
  blender --background --python scripts/blender/bake_bonkimals_glb.py -- --input <src.blend> --output public/assets/bonkimals/models/<id>.glb

Contract (must match bm-sim / frontend):
- +Y up, +Z forward, origin at feet (y=0)
- Bones: torso (root) -> head, left_arm, right_arm, left_foot, right_foot
- rig_poses order: [torso, head, left_arm, right_arm, left_foot, right_foot]
- Clips @30fps: idle, walk, run, jump, slap, grab, stunned, celebrate, skill, ledge_hang, ledge_climb
"""
import argparse
import sys

REQUIRED_BONES = ["torso", "head", "left_arm", "right_arm", "left_foot", "right_foot"]
REQUIRED_CLIPS = [
    "idle",
    "walk",
    "run",
    "jump",
    "slap",
    "grab",
    "stunned",
    "celebrate",
    "skill",
    "ledge_hang",
    "ledge_climb",
]
FPS = 30


def parse_args(argv):
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--validate-only", action="store_true")
    return p.parse_args(argv)


def push_actions_to_nla(arm):
    if not arm.animation_data:
        arm.animation_data_create()
    # Clear existing NLA tracks so re-bakes are deterministic
    for track in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(track)
    arm.animation_data.action = None

    pushed = []
    for clip_name in REQUIRED_CLIPS:
        action = next((a for a in bpy.data.actions if a.name == clip_name), None)
        if not action:
            continue
        track = arm.animation_data.nla_tracks.new()
        track.name = clip_name
        start = int(round(action.frame_range[0]))
        strip = track.strips.new(clip_name, start, action)
        strip.name = clip_name
        pushed.append(clip_name)
    return pushed


def main():
    args = parse_args(sys.argv)
    try:
        global bpy
        import bpy  # type: ignore
    except Exception as e:
        print("ERROR: must run inside Blender (bpy unavailable):", e)
        return 2

    bpy.ops.wm.open_mainfile(filepath=args.input)

    # Validate armature bones & hierarchy
    arm = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    if not arm:
        print("ERROR: no armature found")
        return 1

    names = {b.name for b in arm.data.bones}
    missing = [b for b in REQUIRED_BONES if b not in names]
    if missing:
        print("ERROR: missing bones:", ", ".join(missing))
        return 1

    torso_bone = arm.data.bones["torso"]
    if torso_bone.parent is not None:
        print("ERROR: torso must be root bone (has parent:", torso_bone.parent.name, ")")
        return 1
    for child_name in REQUIRED_BONES[1:]:
        b = arm.data.bones[child_name]
        if b.parent is None or b.parent.name != "torso":
            print(f"ERROR: bone {child_name} must have parent 'torso'")
            return 1

    print("OK bones:", ", ".join(REQUIRED_BONES))

    actions = {a.name for a in bpy.data.actions}
    missing_clips = [c for c in REQUIRED_CLIPS if c not in actions]
    if missing_clips:
        print("WARN: missing clips:", ", ".join(missing_clips))
    else:
        print("OK clips:", ", ".join(REQUIRED_CLIPS))

    if args.validate_only:
        return 0

    bpy.context.scene.render.fps = FPS
    pushed = push_actions_to_nla(arm)
    print("NLA tracks:", ", ".join(pushed))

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
        export_def_bones=True,
    )
    print("Exported:", args.output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
