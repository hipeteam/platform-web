$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path "$PSScriptRoot\..\..")

Write-Host "=== Building Wave-5 Bonkimals 3D Assets & Pose Tables ==="
node scripts/blender/build_rigged_bonkimals_assets.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== Running Wave-5 Validation Gate ==="
node scripts/blender/validate_bonkimals_assets.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$Blender = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
if (Test-Path $Blender) {
  Write-Host "=== Optional Blender .blend Sync ==="
  $ids = @('bo', 'miu', 'mochi', 'bep', 'com', 'bong', 'hatde', 'bu')
  foreach ($id in $ids) {
    & $Blender --background --python scripts/blender/rig_and_bake_plushie.py -- --input-glb "public/assets/bonkimals/models/$id.glb" --output-blend "scripts/blender/sources/$id.blend" | Out-Null
    & $Blender --background --python scripts/blender/bake_bonkimals_glb.py -- --input "scripts/blender/sources/$id.blend" --validate-only
  }
} else {
  Write-Host "Blender binary not installed locally; headless Node/@gltf-transform pipeline completed all .glb + anim/*.bin deliverables."
}
