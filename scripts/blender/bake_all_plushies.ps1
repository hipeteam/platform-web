$ErrorActionPreference = 'Stop'
$Blender = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$ids = @('bep', 'bo', 'bong', 'bu', 'com', 'hatde', 'miu', 'mochi')

foreach ($id in $ids) {
  Write-Host "=== Baking $id ==="
  & $Blender --background --python scripts/blender/rig_and_bake_plushie.py -- --input-glb "public/assets/bonkimals/models/$id.glb" --output-blend "scripts/blender/sources/$id.blend" | Out-Null
  & $Blender --background --python scripts/blender/bake_bonkimals_glb.py -- --input "scripts/blender/sources/$id.blend" --output "scripts/blender/sources/${id}_raw.glb" | Select-String "OK |NLA |Exported:|ERROR"
  npx @gltf-transform/cli optimize "scripts/blender/sources/${id}_raw.glb" "public/assets/bonkimals/models/$id.glb" --compress meshopt --join-named false --flatten false --simplify-error 0.003 --simplify-ratio 0.35 | Select-String "info:"
  Remove-Item "scripts/blender/sources/${id}_raw.glb" -ErrorAction SilentlyContinue
}

node -e "const v=require('gltf-validator'),fs=require('fs'),path=require('path');const dir='public/assets/bonkimals/models';Promise.all(fs.readdirSync(dir).filter(f=>f.endsWith('.glb')).map(async f=>{const b=new Uint8Array(fs.readFileSync(path.join(dir,f)));const r=await v.validateBytes(b);console.log(f,'size:',b.length,'errors:',r.issues.numErrors);if(r.issues.numErrors>0||b.length>=300*1024)process.exitCode=1;}));"
