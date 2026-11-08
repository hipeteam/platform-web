# Backlog tạo model 3D cho thú

File này là danh sách prompt theo trạng thái model trong `src/features/anima-arena/services/beastModelCatalog.ts`. Một loài chỉ được xem là **đã có model phù hợp** khi mapping runtime trỏ tới mesh đúng loài; model khác loài đang dùng tạm được liệt kê riêng ở cuối và vẫn cần tạo thay thế. Những species không có model phù hợp hiện bị ẩn khỏi sổ thú, gacha, cửa hàng và encounter cho tới khi có asset.

## Prompt use: 500-character limit

For each species, paste the row prompt followed by the shared suffix, separated by one space. Count spaces; the combined prompt must stay at or below 500 characters. Each species prompt already describes its movement. Do not add another pose suffix or negative prompt.

**Shared suffix (use exactly):**

`Stylized-realistic RPG creature; species-accurate anatomy and silhouette, fine layered natural surface detail, matte PBR, restrained element glow, full body, three-quarter view. Avoid plastic/toy gloss, generic anatomy, extra limbs, text, base.`

Keep the species, signature features, and action in the row prompt. The shared suffix sets game style, natural materials, and framing. Rigging and animation are separate; preview the generated model in the arena before replacing a GLB.

## Backlog ưu tiên tạo mới

Các loài dưới đây hiện không có mapping tới model phù hợp. Đây là danh sách lấy từ catalog và đã gộp các biến thể có thể dùng chung mesh.

Độ hiếm dự kiến lấy theo rarity hiện cấu hình trong catalog; mức ưu tiên chỉ quyết định thứ tự tạo model, không quyết định độ hiếm.

### Thần Thoại (Mythic)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P1 | Hydra Phong Lôi | `tempest_hydra` | Mythic (Thần Thoại) | — | Storm hydra: four crested heads on separate fanned necks. One quadruped body, shoulders, chest and pelvis; exactly four jointed legs in front/rear pairs, feet grounded. Necks rise from shoulders. One tail; blue-white lightning. No wings or extra heads. |
| P1 | Cá Sấu Đầm Cổ Đại | `marsh_leviathan` | Mythic (Thần Thoại) | Có thể dùng chung mesh với `fen_crocodile` | Ancient marsh crocodile lunging low: one armored body, broad shoulders and hips, four short braced legs, one tapering tail; closed tooth-lined jaws and ridged back. |

### Sử Thi (Epic)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P1 | Cá Sấu Lầy | `fen_crocodile` | Epic (Sử Thi) | Thủy Tể Đầm (`marsh_leviathan`) nếu muốn cùng họ cá sấu | Marsh crocodile poised to lunge: low single body, narrow closed tooth-lined snout, ridged armored back, four splayed legs and one long tail. |

### Hiếm (Rare)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P1 | Huyền Vũ Thần Pháo | `leviathan_cannon` | Rare (Hiếm) | — | Xuanwu: jade tortoise with one domed shell, four stout legs and forward water cannon. One slender serpent coils around shell; show both heads, no serpent limbs. |
| P1 | Vạn Cổ Thụ Thần | `gaia_titan` | Rare (Hiếm) | — | Living tree guardian stepping forward: one broad bark trunk with a face, leafy crown, exactly two branch arms and two root legs; one arm raised, no extra limbs. |
| P1 | Cá Đuối San Hô | `coral_manta` | Rare (Hiếm) | — | Coral manta gliding underwater: flat diamond disc, broad paired pectoral fins, forward cephalic lobes, top-set eyes, underside mouth and one long tail; no legs. |
| P2 | Cá Đuối Rừng Đước | `mangrove_ray` | Rare (Hiếm) | — | Mangrove stingray gliding level underwater: flat leaf-shaped disc, paired root-patterned fins, top-set eyes, underside mouth and one thin tail; no legs. |
| P2 | Kính Lý | `mirror_carp` | Rare (Hiếm) | — | Mirror carp swimming level: one stout scaled fish body, reflective plate scales, paired side fins, dorsal fin and forked tail; raised head, closed mouth, no legs. |
| P1 | Cốc Hồng | `flare_ibis` | Rare (Hiếm) | Cốc Bình Minh (`dawn_ibis`) | Pink ibis flying: one bird body, long down-curved closed bill and elongated neck, two broad beating wings, two legs trailing; blush and coral plumage. |
| P1 | Cú Sương Lam | `mist_owl` | Rare (Hiếm) | Cú Mưa Đá (`hail_owl`) | Blue mist owl flying silently: one compact bird body, round facial disc, forward eyes, short hooked beak, two broad feathered wings and two lowered talons. |
| P1 | Ly Bão | `storm_lynx` | Rare (Hiếm) | Phong Ly Nanh (`zephyr_lynx`) | Storm lynx crouched to pounce: one feline body, exactly four broad paws, upright ear tufts, bobbed tail, tawny rosettes and wind-blue shoulder streaks. |
| P1 | Hắc Nham Viên | `basalt_ape` | Rare (Hiếm) | — | Muscular basalt ape crouched forward on knuckles: one broad chest, heavy brow, two long arms and two legs; one arm reaching, dark stone plates and restrained glowing cracks. |
| P2 | Trư Tiên Gai | `quill_porcupine` | Rare (Hiếm) | — | Stocky porcupine braced forward: one rounded body, four short legs, calm small face and long rigid quills fanned across its back. |
| P2 | Hồn Đầm | `mire_wisp` | Rare (Hiếm) | — | Small swamp lantern amphibian leaning forward: one compact body, four tiny feet, clear face and green flame contained inside a translucent chest. |

### Thường (Common)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P2 | Cá Đuối Đỉa | `leech_ray` | Common (Thường) | — | Dark swamp stingray gliding underwater: flat diamond disc, broad paired fins, top-set eyes, sucker mouth underneath and one long thin tail; no legs. |
| P2 | Lươn Tia | `spark_eel` | Common (Thường) | — | Electric eel in a low S-curve: one continuous thick body, raised blunt head, small side fins and lightning bands along its back; no legs. |
| P1 | Thạch Trư | `granite_boar` | Common (Thường) | Trư Nham (`magma_boar`) | Wild boar charging head-low: one solid body, blunt snout, short tusks, bristly mane, exactly four cloven hooves and charcoal stone plates. |
| P1 | Kỳ Nhông Bùn | `bog_newt` | Common (Thường) | Kỳ Nhông Tro Hồng (`cinder_newt`) | Mud newt crouched to dart: one long low body, broad head, four short legs, frilled gills behind the head and one tapering tail. |
| P2 | Mamút Lông | `polar_bear` | Common (Thường) | — | Woolly mammoth braced to charge: one massive shaggy body, domed head, two curved tusks, one short trunk and four pillar-like legs. |
| P2 | Băng Điêu | `rime_weasel` | Common (Thường) | — | Winter stoat stretched low in a dash: one long body, narrow muzzle, small rounded ears, four short legs, one tail and dense pale coat. |
| P2 | Bọ Tê Giáp Thạch | `iron_beetle` | Common (Thường) | — | Stone-armored beetle braced low; six articulated legs, one upright head horn, hard ridged elytra and visible insect face. |
| P2 | Hạc Chạng | `dusk_crane` | Common (Thường) | — | Dusk crane flying: one bird body, long neck, straight closed beak, two broad beating wings and two trailing legs; violet flight feathers. |
| P2 | Bọ Ba Thùy | `obsidian_crab` | Common (Thường) | — | Trilobite braced low; oval segmented shell, three clear lengthwise lobes and many small legs underneath; not a modern crab. |
| P2 | Dực Long | `iron_owl` | Common (Thường) | — | Crested pterosaur gliding: one streamlined body, backward head crest, long toothless beak, two elongated forelimbs forming membrane wings and two tucked hind feet. |
| P2 | Hỏa Tinh Lò | `cinder_hawk` | Common (Thường) | — | Small fire hawk flying: one bird body, upright flame crest, hooked closed beak, two spread ember-feathered wings and two lowered talons. |
| P2 | Nhảy Tro | `ash_hopper` | Common (Thường) | — | Ash grasshopper at peak of leap: compact thorax, six articulated legs; oversized hind pair kicked back, four shorter front/middle legs reaching, short antennae. |

## Model đang dùng tạm hoặc cần duyệt

Các mapping này đang tồn tại trong runtime nhưng cần thay hoặc duyệt mesh thực tế. Prompt tạo thay thế nằm ở backlog phía trên. Sau khi thêm model mới, cập nhật mapping trong `beastModelCatalog.ts`.

| Loài | speciesId | Độ hiếm hiện tại | Model đang gán | Vấn đề |
| --- | --- | --- | --- | --- |
| Sên Rêu | `moss_slug` | Common (Thường) | `moss-slug.glb` | GLB vừa được gán; cần duyệt silhouette/chất liệu trong arena. File có mesh tĩnh, không có animation clip. |
| Tước Tĩnh Điện | `static_finch` | Common (Thường) | `static-finch.glb` | GLB vừa được gán; cần duyệt silhouette/chất liệu trong arena. File có mesh tĩnh, không có animation clip. |
| Hổ Răng Kiếm | `snow_lynx` | Rare (Hiếm) | `saber-tooth-tiger.glb` | GLB Hổ Răng Kiếm do người dùng cung cấp; Thạch Trư dùng riêng `swamp-boar.glb`. |
| Hải Ba Linh Quy | `tidal_tortoise` | Rare (Hiếm) | không có mapping | Cần prompt rùa mai sóng riêng nếu model rùa hiện tại không thể hiện được đặc điểm này. |
| Huyền Vũ Thần Pháo | `leviathan_cannon` | Rare (Hiếm) | không có mapping | Prompt mới đã thêm ở backlog Rare: rùa Huyền Vũ có rắn quấn mai và họng pháo nước tích hợp. Khi thay bằng mesh đúng, bỏ dấu rắn mai procedural để tránh bị nhân đôi. |
| Băng Phong Raptor | `raptor_frost` | Rare (Hiếm) | không có mapping | Có thể dùng chung `raptor.glb` sau khi xác nhận runtime mapping/tiến hóa; không tạo trùng nếu chỉ đổi màu. |
| Bạch Hổ | `obsidian_lynx` | Legendary (Huyền Thoại) | `white-tiger.glb` | Được ghi nhận là hổ trắng; vẫn cần duyệt mesh thực tế. |
| Cua Xỉ | `slag_crab` | Rare (Hiếm) | `qm-Crab.glb` | Đã map tới model cua Quaternius; giữ asset này cho Cua Xỉ. |
| Cá Đuối San Hô | `coral_manta` | Rare (Hiếm) | Đã gỡ mapping `coral-manta.glb` | Preview thực tế đang hiện chim, không phải cá đuối. Giữ loài ẩn tới khi có model manta đúng. |
| Bọ Ba Thùy | `obsidian_crab` | Common (Thường) | Đã gỡ mapping `qm-Crab.glb` | Asset cũ là cua, không phải bọ ba thùy; loài được ẩn cho tới khi tạo mesh đúng trong backlog. |
| Thạch Trư | `granite_boar` | Common (Thường) | `swamp-boar.glb` | GLB Thạch Trư do người dùng cung cấp; model Hổ Răng Kiếm được tách riêng thành `saber-tooth-tiger.glb`. |
| Xà Bùn | `silt_serpent` | Rare (Hiếm) | `aurora-wyrm.glb` | Mesh rồng dài; cần xác nhận silhouette rắn trước khi xem là hoàn tất. |
| Long Cực Quang | `aurora_wyrm` | Mythic (Thần Thoại) | `dragon.glb` | Dùng tạm rồng bốn chân; cần duyệt mesh thực tế và màu/chi tiết cực quang. |

> Mapping và sidecar chỉ cho biết ý định sử dụng, không chứng minh silhouette đúng. Hãy duyệt từng GLB trong preview; nếu sai loài thì bỏ mapping runtime và giữ prompt tương ứng trong backlog.

## Tận dụng asset chưa được map

Các asset dưới đây đã được nối với species trong catalog/runtime. Các loài mới có bộ chỉ số chiến đấu và đã vào các pool gameplay; `gaia-titan.glb` vẫn cần xác nhận quyền sử dụng trước khi phân phối công khai.

| Asset có sẵn | Hướng tận dụng | Trạng thái và prompt/đặc điểm cần giữ |
| --- | --- | --- |
| `moss-slug.glb` | Sên Rêu (`moss_slug`) | GLB do người dùng cung cấp; mesh tĩnh, không có animation clip. Cần xác nhận license và duyệt preview trước khi phát hành công khai. |
| `static-finch.glb` | Tước Tĩnh Điện (`static_finch`) | GLB do người dùng cung cấp; mesh tĩnh, không có animation clip. Cần xác nhận license và duyệt preview trước khi phát hành công khai. |
| `parrot.glb` | Vẹt Mỏ Lửa (`ember_parrot`) | Loài mới đã vào gameplay: vẹt hỏa hệ xạ thủ, model chim có animation clip. |
| `skeleton.glb` | Cốt Binh Hắc Giáp (`bone_sentinel`) | Loài mới đã vào gameplay: cốt binh Ám hệ tank; GLB có rig và clip đi/đánh. Kiểm tra license trước khi phân phối asset này. |
| `qm-Frog.gltf` | Thiềm Băng (`glacier_toad`) | Map trực tiếp vào cóc/ếch có rig, thay model ếch than cũ không phù hợp; loài giữ bộ kỹ năng tank Băng. |
| `qm-Ghost.gltf` | Hồn Đầm (`mire_wisp`) | Đã map vào loài linh thể đầm có sẵn; dùng animation bay/đánh từ pack Quaternius CC0. |
| `qm-Mushnub.gltf` | Nấm Bào Tử (`spore_mushnub`) | Loài mới đã vào gameplay: nấm Mộc hệ hỗ trợ, model có rig và clip riêng. |
| `gaia-titan.glb` | Hồn Mộc Cổ (`gaia_wisp`) | Loài mới dùng silhouette linh thể cây, không còn gán cho Vạn Cổ Thụ Thần. License bên xuất asset đang UNKNOWN; xác nhận quyền sử dụng trước khi phát hành công khai. |

Các loài trong bảng này đã có speciesId, stats, kỹ năng và mapping model. Chúng tham gia pool gacha/shard shop theo rarity hiện tại và hiển thị ở sổ thú.

## Quy tắc duyệt asset

1. Xem GLB ở preview trước khi đưa vào source.
2. Xác nhận đúng silhouette con vật, không chỉ đúng tên file hoặc màu.
3. Ghi nguồn/giấy phép vào sidecar `*-license.txt`.
4. Thêm model vào `beastModelCatalog.ts`; chỉ sau đó mới đưa loài trở lại sổ thú/gacha/encounter.
5. Với biến thể cùng loài, dùng chung mesh và chỉ đổi màu/dấu hiệu nhỏ; không tạo prompt trùng.
