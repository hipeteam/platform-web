# Bonkimals Character Visual Bible (9 Active Roster Characters)

> **Purpose:** Authoritative 3D visual specification derived from `public/assets/bonkimals/references/{id}-turnaround.png` for the Blender 5.3.0 (`bpy`) rebuild pipeline.
> **Shared Contract:** +Y up, +Z forward, 1 unit = 1 meter, sole at `y = 0.0`, A-pose rest, 28 Tier-1 gameplay bones (`0..27`), 7 shape keys (`basis` + 6 expression morphs), LOD0 `3,500–5,500` tris, LOD1 `<= 1,500` tris, GLB `<= 600 KB`, fabric PBR (albedo + stitch/fuzz normal + roughness).

---

## 1. `bo` — Bơ (Corgi)
- **Reference:** `public/assets/bonkimals/references/bo-turnaround.png` (front / side / back, A-pose, neutral gray backdrop).
- **Dimensions (Target):** Height `~1.54m` (ear tips), sole `y = 0.0`.
- **Palette:** Warm golden-tan `#E89B48`, cream-white `#F7EFE2` (muzzle, forehead blaze, chest fluff, belly oval, paw tips, sock feet), soft pink `#F2A7B5` (inner ears, paw pads), dark brown `#4A2B1D` (nose), glossy black `#141414` (eyes).
- **Silhouette & Features:**
  - Upright Corgi ears with pink inner-ear recess.
  - Cheek tuft flares + sculpted cream chest fluff collar.
  - Stubby round pom-pom tail at lower back.
  - 3-toe plushie paws + soft plush fabric micro-fuzz & seam lines.
- **Cosmetic / Client-only:** Ear-tip bounce, tail wag (no extra gameplay bones).
- **Status:** Reference signed off; baseline layout standard for all 9 characters.

## 2. `miu` — Miu (Calico Cat)
- **Reference:** `public/assets/bonkimals/references/miu-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.62m` (ear tips), sole `y = 0.0`.
- **Palette:** Warm cream `#F3DEC0` base, orange-ginger `#E8923B` & taupe-brown `#A8836B` calico patches, off-white `#FAF6F0` (muzzle, belly oval, paw tips, feet), pink `#F29EB0` (inner ears, triangle nose, paw pads), glossy black `#141414` (eyes).
- **Silhouette & Features:**
  - Pointed triangular cat ears (left ear orange, right ear taupe from front view).
  - Asymmetric calico patches on face, back, and right arm/leg.
  - Long curved S-shaped cat tail with taupe tip.
- **Cosmetic / Client-only:** Curved tail sway, ear twitch.
- **Status:** Reference signed off.

## 3. `mochi` — Mochi (Bunny)
- **Reference:** `public/assets/bonkimals/references/mochi-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.90m` (including tall upright bunny ears), sole `y = 0.0`.
- **Palette:** Warm ivory-white `#F5F0EA` base, pastel pink `#F4B6C9` (inner ears, cheek blushes, belly oval, nose, paw pads), glossy black `#141414` (eyes).
- **Silhouette & Features:**
  - Two tall upright oval bunny ears with pink inner channels.
  - Round puff cotton-ball tail at lower back.
  - Visible center head/back plushie stitch seam.
- **Cosmetic / Client-only:** Long ear spring-physics flop during jumps/impacts.
- **Status:** Reference signed off.

## 4. `bep` — Bếp (Duckling)
- **Reference:** `public/assets/bonkimals/references/bep-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.60m` (head tuft), sole `y = 0.0`.
- **Palette:** Sunny butter-yellow `#F7D24B` base, cream `#FAF2D8` (belly oval), tangerine-orange `#EC8B37` (wide duck bill, webbed feet), glossy black `#141414` (eyes).
- **Silhouette & Features:**
  - Pear-shaped plump duckling body with flipper-like arms (no fingers).
  - 3-feather head tuft at crown.
  - Wide rounded orange duck bill and upturned stubby tail.
  - Flat webbed orange duck feet (`y = 0.0`).
- **Cosmetic / Client-only:** Head tuft & tail bob.
- **Status:** Reference signed off.

## 5. `com` — Cốm (Frog)
- **Reference:** `public/assets/bonkimals/references/com-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.42m`, sole `y = 0.0`.
- **Palette:** Mint-leaf green `#6AC483` base, pale lime-cream `#DCEFB2` (lower jaw, belly oval), coral-pink `#F07C74` (round cheek blushes), forest green `#3E8354` (back spots, nostrils, smile), glossy black `#141414` (protruding top eyes).
- **Silhouette & Features:**
  - Wide frog head with two bulbous top-mounted eye domes.
  - Wide stitched smile + two nostril dots + coral cheek circles.
  - Asymmetric dark green spots on back + small round nub tail + 3-toed webbed feet/hands.
  - Visible vertical plush seam on back of head/legs.
- **Cosmetic / Client-only:** Cheek/throat puff on skill.
- **Status:** Reference signed off.

## 6. `bong` — Bông / Xù (Red Panda)
- **Reference:** `public/assets/bonkimals/references/bong-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.54m`, sole `y = 0.0`.
- **Palette:** Burnt rust-orange `#C95B2B` (head, back, tail stripes), dark espresso brown `#472C21` (belly, arms, legs, ear backs, eye tear-stripes, tail tip/rings), cream-white `#F3EAD8` (muzzle, cheek patches, eyebrow ovals, ear rims), plum-dark `#432638` (nose).
- **Silhouette & Features:**
  - Fluffy cheek-tufted round ears with cream rims & dark backs.
  - Distinct cream eyebrow ovals + cheek masks.
  - Thick, long striped raccoon/red-panda tail (orange & dark brown rings).
  - Long-pile plush fur texture feel (achieved via subtle normal/roughness + silhouette).
- **Cosmetic / Client-only:** Thick striped tail spring sway.
- **Status:** Reference signed off.

## 7. `hatde` — Hạt Dẻ (Capybara with Tangerine)
- **Reference:** `public/assets/bonkimals/references/hatde-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.62m` (top of tangerine), sole `y = 0.0`.
- **Palette:** Warm caramel-brown `#B87844` base, dark cocoa `#68432B` (square snout, small ears, paws, feet), sandy-cream `#E9CFA6` (belly oval), bright tangerine `#F58B1F` + leaf green `#5C8D3E` (mandarin orange on head), half-lidded dark eyes with white sclera crescent.
- **Silhouette & Features:**
  - Iconic boxy/rounded capybara snout with dark brown nose-plate and vertical philtrum line.
  - Signature **chill half-lidded eyes** (distinctive sleepy expression).
  - **Tangerine fruit + single green leaf** balanced on top of head (client-only subtle wobble, or baked to head mesh within `<= 1.65m` budget).
  - No tail (or minimal rounded rump), short rounded ears.
- **Cosmetic / Client-only:** Tangerine wobble on head.
- **Status:** Reference signed off.

## 8. `bu` — Bự (Blue Dino)
- **Reference:** `public/assets/bonkimals/references/bu-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.55m`, sole `y = 0.0`.
- **Palette:** Sky-pastel blue `#8BC7EE` base, pale ice-blue `#CAE6F9` (ribbed horizontal-quilted belly oval), cobalt-royal blue `#2F69B7` (dorsal ridge spikes, back spots, nostrils), glossy black `#141414` (eyes).
- **Silhouette & Features:**
  - Rounded dinosaur snout with stitched mouth seam & 2 blue nostril dots.
  - Row of rounded cobalt-blue plush dorsal spikes running from crown down the thick tapered dino tail.
  - Quilted horizontal stitch lines across the belly pad + spotted back.
- **Cosmetic / Client-only:** Tail & dorsal spike sway.
- **Status:** Reference signed off.

## 9. `bang` — Băng (Penguin)
- **Reference:** `public/assets/bonkimals/references/bang-turnaround.png` (front / side / back, A-pose).
- **Dimensions (Target):** Height `~1.56m`, sole `y = 0.0`.
- **Palette:** Slate-denim blue `#587A9E` base, crisp snow-white `#F4F7FA` (heart-shaped face mask + large belly), sky-cyan `#7CC4DF` (under-wing lining), warm golden-orange `#EB9D43` (rounded beak + webbed feet), glossy black `#141414` (eyes).
- **Silhouette & Features:**
  - Egg-shaped plump penguin body with seamless head-to-torso transition.
  - Heart-shaped white facial mask around glossy eyes and short orange beak.
  - Flipper arms with cyan underside + short pointed tail + flat webbed orange feet.
- **Cosmetic / Client-only:** Flipper flap & waddle sway.
- **Status:** Reference signed off.
