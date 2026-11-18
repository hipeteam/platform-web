# Bonkimals Blender Pipeline (scripts)
- `bake_bonkimals_glb.py`: headless Blender validation/export scaffold enforcing 6-bone rig + 30fps clip contract.
- Pair with `npx gltf-transform optimize` and `npx gltf-validator public/assets/bonkimals/models/*.glb`.
- If Blender MCP is available in a sandboxed environment, mirror these steps via MCP tool calls; prefer CLI for reproducibility/CI.
