# Performance Audit — DevNexus Frontend

Status: PARTIAL

## Tools Available
- Lighthouse CI (recommended, not yet installed)
- Vitest 5.1.0 (unit tests)
- Playwright 1.52.0 (E2E, can capture performance traces)

## Metrics to Collect
- Initial page load time
- JavaScript bundle size
- Rendering time (LCP, FID, CLS via Lighthouse)
- Image loading (2D thumbnails, 3D GLB models)
- Memory usage
- Long tasks
- WebGL errors (3D rendering)

## Bundle Analysis (vite.config.ts)
Manual chunks configured: mui-icons, ui-vendor, query-vendor, network-vendor
chunkSizeWarningLimit: 550 KB

## 3D Asset Sizes (public/assets/models/beasts/)
Notable large files: gaia-titan.glb (29MB), moss-slug.glb (32MB), static-finch.glb (34MB), qilin.glb (7.5MB), ember-lizard.glb (6MB)

## 3D Asset Sizes (public/assets/models/beasts/)
Notable large files: gaia-titan.glb (29MB, 4096x4096 PBR textures ×3 = ~28MB textures, no animations), moss-slug.glb (32MB), static-finch.glb (34MB), qilin.glb (7.5MB, has Walk animation), ember-lizard.glb (6MB)

## glTF Transform inspection results
- gaia-titan.glb: 1 material (PBR baseColor+normal+metallicRoughness, 4096x4096 textures), NO animations, doubleSided ✓
- qilin.glb: 1 material (PBR baseColor+emissive, 2048x2048), 1 animation "Walk" (81 channels, 974 keyframes, 1s duration)
- tree.glb: 1 material (no textures), 68 vertices, 128 indices, no animations

## Findings
NONE yet (Lighthouse CI not yet run against dev server)

## Next
Install Lighthouse CI (done: lhci available), run against dev server on port 3000, collect Core Web Vitals per route.