# Backlog tạo model 3D cho thú

File này là danh sách prompt theo trạng thái model trong `src/features/anima-arena/services/beastModelCatalog.ts`. Một loài chỉ được xem là **đã có model phù hợp** khi mapping runtime trỏ tới mesh đúng loài; model khác loài đang dùng tạm được liệt kê riêng ở cuối và vẫn cần tạo thay thế. Những species không có model phù hợp hiện bị ẩn khỏi sổ thú, gacha, cửa hàng và encounter cho tới khi có asset.

## Cách tạo

Mỗi dòng backlog gồm tên và `speciesId` phải giữ nguyên để đối chiếu catalog. Dán mô tả tiếng Anh rồi nối hậu tố chung bên dưới. Tạo một mesh cho loài đại diện; các biến thể chỉ đổi màu không cần prompt riêng. Không thêm bệ/đế, chữ hoặc icon. Mesh phải có dáng chiến đấu ba phần tư, trọng tâm hướng về trước và silhouette nhận diện rõ loài. Prompt không khóa trục mũi; ứng dụng sẽ xoay model theo hướng chiến đấu.

**Hậu tố chung:**

`Chunky stylized battle creature, big readable head, solid body, three-quarter combat stance, weight forward, ready to strike, simple clean shapes, natural markings grown from the body, no floating icons, no base, plain neutral background, no text.`

Với loài bơi/bay, thay `feet planted` bằng mô tả tư thế bơi/lượn phù hợp. Với chim đậu, ghi rõ hai chân dài chạm đất và cánh cụp. Không yêu cầu rig/animation trong prompt mesh; nếu cần walk, rig/clip được xử lý ở bước riêng.

## Backlog ưu tiên tạo mới

Các loài dưới đây hiện không có mapping tới model phù hợp. Đây là danh sách lấy từ catalog và đã gộp các biến thể có thể dùng chung mesh.

Độ hiếm dự kiến lấy theo rarity hiện cấu hình trong catalog; mức ưu tiên chỉ quyết định thứ tự tạo model, không quyết định độ hiếm.

### Thần Thoại (Mythic)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P1 | Hydra Phong Lôi | `tempest_hydra` | Mythic (Thần Thoại) | — | One large storm hydra with four distinct long necks and four readable heads emerging from a single heavy quadruped torso, four legs and one tail, lightning crests grown from the heads, one continuous animal, no duplicated bodies, no fox tails. |
| P1 | Cá Sấu Đầm Cổ Đại | `marsh_leviathan` | Mythic (Thần Thoại) | Có thể dùng chung mesh với `fen_crocodile` | A massive ancient marsh crocodile, very long low armored torso, huge heavy jaws, ridged back, thick tapering tail and four short braced legs, formidable but unmistakably a crocodilian, no shell or serpent neck. |

### Sử Thi (Epic)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P1 | Cá Sấu Lầy | `fen_crocodile` | Epic (Sử Thi) | Thủy Tể Đầm (`marsh_leviathan`) nếu muốn cùng họ cá sấu | A marsh crocodile with a long low armored body, narrow tooth-filled jaws, long tapering tail, four short splayed legs, raised eyes and ridged back, braced to lunge from wetland mud; clearly a crocodile, not a boar, lizard or turtle. |

### Hiếm (Rare)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P0 | Hổ Răng Kiếm | `snow_lynx` | Rare (Hiếm) | — | A bulky saber-toothed cat with two prominent curved fangs, thick chest, four powerful paws, pale snow-covered fur and a compact feline face, crouched to pounce; unmistakably a big cat, not a boar or wolf. |
| P1 | Huyền Vũ Thần Pháo | `leviathan_cannon` | Rare (Hiếm) | — | A single northern Xuanwu guardian, a massive dark jade tortoise with four stout legs, a broad domed armored shell, a clearly visible tortoise head, and one short water-cannon barrel organically built into the front of the shell and aimed forward; one slender aquatic serpent coils tightly around the shell with its own small head visible beside the tortoise head, both joined as one creature, not separate animals; deep navy and bronze shell details, a blue glow inside the cannon, weight-forward three-quarter battle stance, unmistakably a tortoise-and-serpent guardian with an integrated cannon, no extra limbs, no crew, no detached weapon, no floating symbols. |
| P1 | Vạn Cổ Thụ Thần | `gaia_titan` | Rare (Hiếm) | — | A colossal living tree guardian with a broad solid trunk torso, thick root legs, branch arms, bark-covered shoulders, a leafy canopy growing from its upper back and a stern face formed in the trunk; grounded and weighty, unmistakably a walking tree, not a ghost, floating spirit, mushroom or humanoid in a robe. |
| P1 | Cá Đuối San Hô | `coral_manta` | Rare (Hiếm) | — | A broad manta ray with a flat diamond-shaped disc, wide wing-like pectoral fins, two forward cephalic lobes, eyes on top and a long thin tail, swimming level through a coral reef; unmistakably a ray, no legs, shell, eel body or upright pose. |
| P2 | Cá Đuối Rừng Đước | `mangrove_ray` | Rare (Hiếm) | — | A mangrove stingray with a broad flat leaf-shaped disc, wide pectoral fins patterned like mangrove roots, eyes on top and a long thin tail, gliding between shallow-water roots; clearly a ray, no legs, shell or eel body. |
| P2 | Kính Lý | `mirror_carp` | Rare (Hiếm) | — | A stout fantasy mirror carp lying horizontally on its belly, broad fish body, visible scales like polished glass, side fins spread naturally, forked tail and raised head; ready to surge forward, not upright, not a ray, no legs. |
| P1 | Cốc Hồng | `flare_ibis` | Rare (Hiếm) | Cốc Bình Minh (`dawn_ibis`) | A scarlet ibis with a long curved downturned bill, elongated neck, compact feathered body, long sturdy legs and folded wings, leaning forward to peck; unmistakably an ibis, ash-grey uncolored plumage, not an owl or generic songbird. |
| P1 | Cú Sương Lam | `mist_owl` | Rare (Hiếm) | Cú Mưa Đá (`hail_owl`) | A stout owl with a large round facial disc, forward-facing eyes, short hooked beak, compact body, folded wings and two strong taloned feet, poised to strike; unmistakably an owl, plain grey plumage, not a parrot or songbird. |
| P1 | Ly Bão | `storm_lynx` | Rare (Hiếm) | Phong Ly Nanh (`zephyr_lynx`) | A compact lynx with tufted ears, short bobbed tail, broad paws, spotted tawny fur and muscular shoulders, crouched in a wind-swept pouncing stance; clearly a lynx, not a fox or wolf, plain grey uncolored materials. |
| P1 | Hắc Nham Viên | `basalt_ape` | Rare (Hiếm) | — | A muscular gorilla-like ape with long arms, broad chest, knuckle-supported stance and expressive heavy brow, volcanic basalt plates and restrained glowing cracks grown into its dark hide, ready to punch; clearly an ape, not a golem or bear. |
| P2 | Trư Tiên Gai | `quill_porcupine` | Rare (Hiếm) | — | A stocky porcupine with a clear small mammal face, rounded body, four short legs and long rigid quills growing across its back, braced defensively with quills angled outward; unmistakably a porcupine, not a hedgehog ball, boar or spiky rock. |
| P2 | Hồn Đầm | `mire_wisp` | Rare (Hiếm) | — | A small swamp lantern creature with a compact rounded amphibian body, tiny planted feet, a visible green flame contained inside a translucent chest cavity and a clear face, leaning forward; not a ghost sheet or floating icon. |

### Thường (Common)

| Ưu tiên | Loài gốc | speciesId | Độ hiếm dự kiến | Loài dùng chung cùng mesh | Prompt tiếng Anh |
| --- | --- | --- | --- | --- | --- |
| P2 | Cá Đuối Đỉa | `leech_ray` | Common (Thường) | — | A dark swamp stingray with a broad flat diamond disc, eyes on top, a sucker-like mouth underneath, subtle leech-inspired markings and a long thin tail, gliding close above muddy water; no legs, turtle shell or eel body. |
| P2 | Lươn Tia | `spark_eel` | Common (Thường) | — | A thick electric eel with a smooth cylindrical body coiled in a low S, raised blunt head, small side fins and distinct lightning bands along its back, poised to strike; no legs, no shell, not a flat fish or dragon. |
| P1 | Thạch Trư | `granite_boar` | Common (Thường) | Trư Nham (`magma_boar`) | A powerful wild boar with a broad blunt snout, short curved tusks, upright ears, bristly mane and four cloven hooves, charcoal-grey stone plates naturally embedded in its hide, head lowered in a charging stance; clearly a boar, not a lion or pig statue. |
| P1 | Kỳ Nhông Bùn | `bog_newt` | Common (Thường) | Kỳ Nhông Tro Hồng (`cinder_newt`) | A squat amphibian newt with four short legs, long low body, broad head, visible frilled external gills behind the head and smooth damp skin, crouched to dart forward; unmistakably a newt, not a dinosaur or lizard. |
| P2 | Mamút Lông | `polar_bear` | Common (Thường) | — | A woolly mammoth with a massive shaggy body, domed head, long curved tusks, short trunk, four pillar-like legs and thick winter coat, braced to charge; unmistakably a mammoth, not a bear or bull. |
| P2 | Băng Điêu | `rime_weasel` | Common (Thường) | — | A long-bodied stoat-like weasel with short legs, narrow muzzle, small rounded ears and thick pale winter coat, crouched low to dash forward; clearly a weasel, not a fox or cat. |
| P2 | Bọ Tê Giáp Thạch | `iron_beetle` | Common (Thường) | — | A bulky beetle with six short articulated legs, a hard stone-like elytra shell, one horn grown from its head and a visible insect face, braced low; unmistakably an insect, not a golem or crab. |
| P2 | Hạc Chạng | `dusk_crane` | Common (Thường) | — | A tall crane with a long S-curved neck, long straight beak, long legs, folded wings and a narrow head, standing with its body leaning forward to strike; keep the full neck and legs in frame, plain grey plumage. |
| P2 | Bọ Ba Thùy | `obsidian_crab` | Common (Thường) | — | A prehistoric trilobite with a segmented oval armored shell, three longitudinal body lobes and many small legs visible underneath, low and braced; unmistakably a trilobite, not a modern crab or flat featureless plate. |
| P2 | Dực Long | `iron_owl` | Common (Thường) | — | A pterosaur with a long toothless beak, backward swept head crest, broad membrane wings attached to elongated forelimbs, compact body and tucked feet, banking into a dive; unmistakably a flying reptile, not an owl or feathered bird. |
| P2 | Hỏa Tinh Lò | `cinder_hawk` | Common (Thường) | — | A small fire hawk with a hooked beak, compact feathered torso, two folded ember-colored wings, two sturdy bird legs and a short flame crest, standing ready to lunge; clearly a hawk, not a demon or mammal. |
| P2 | Nhảy Tro | `ash_hopper` | Common (Thường) | — | A stout ash-covered grasshopper-like hopper with oversized folded hind legs, smaller front legs, compact thorax, short antennae and a determined face, crouched to spring; clearly an insect, not a rabbit. |
| P2 | Sên Rêu | `moss_slug` | Common (Thường) | — | A broad low slug with a soft elongated body, visible underside foot, two pairs of short eyestalks, moss and tiny leaves growing along its back, head raised to lunge; no shell, legs or slime-ball shape. |
| P2 | Tước Tĩnh Điện | `static_finch` | Common (Thường) | — | A compact finch with a stout conical beak, rounded feathered body, short folded wings, two feet and a jagged feather crest carrying subtle lightning-shaped markings, leaning forward; unmistakably a small songbird, not a parrot or owl. |

## Model đang dùng tạm hoặc cần duyệt

Các mapping này đang tồn tại trong runtime nhưng cần thay hoặc duyệt mesh thực tế. Prompt tạo thay thế nằm ở backlog phía trên. Sau khi thêm model mới, cập nhật mapping trong `beastModelCatalog.ts`.

| Loài | speciesId | Độ hiếm hiện tại | Model đang gán | Vấn đề |
| --- | --- | --- | --- | --- |
| Hổ Răng Kiếm | `snow_lynx` | Rare (Hiếm) | `granite-boar.glb` | Mesh heo rừng; cần model mèo răng kiếm. |
| Hải Ba Linh Quy | `tidal_tortoise` | Rare (Hiếm) | không có mapping | Cần prompt rùa mai sóng riêng nếu model rùa hiện tại không thể hiện được đặc điểm này. |
| Huyền Vũ Thần Pháo | `leviathan_cannon` | Rare (Hiếm) | không có mapping | Prompt mới đã thêm ở backlog Rare: rùa Huyền Vũ có rắn quấn mai và họng pháo nước tích hợp. Khi thay bằng mesh đúng, bỏ dấu rắn mai procedural để tránh bị nhân đôi. |
| Băng Phong Raptor | `raptor_frost` | Rare (Hiếm) | không có mapping | Có thể dùng chung `raptor.glb` sau khi xác nhận runtime mapping/tiến hóa; không tạo trùng nếu chỉ đổi màu. |
| Bạch Hổ | `obsidian_lynx` | Legendary (Huyền Thoại) | `white-tiger.glb` | Được ghi nhận là hổ trắng; vẫn cần duyệt mesh thực tế. |
| Cua Xỉ | `slag_crab` | Rare (Hiếm) | `qm-Crab.glb` | Đã map tới model cua Quaternius; giữ asset này cho Cua Xỉ. |
| Cá Đuối San Hô | `coral_manta` | Rare (Hiếm) | Đã gỡ mapping `coral-manta.glb` | Preview thực tế đang hiện chim, không phải cá đuối. Giữ loài ẩn tới khi có model manta đúng. |
| Bọ Ba Thùy | `obsidian_crab` | Common (Thường) | Đã gỡ mapping `qm-Crab.glb` | Asset cũ là cua, không phải bọ ba thùy; loài được ẩn cho tới khi tạo mesh đúng trong backlog. |
| Thạch Trư | `granite_boar` | Common (Thường) | `swamp-boar.glb` | Được ghi nhận là heo rừng; cần duyệt mesh thực tế và chi tiết đá. |
| Xà Bùn | `silt_serpent` | Rare (Hiếm) | `aurora-wyrm.glb` | Mesh rồng dài; cần xác nhận silhouette rắn trước khi xem là hoàn tất. |
| Long Cực Quang | `aurora_wyrm` | Mythic (Thần Thoại) | `dragon.glb` | Dùng tạm rồng bốn chân; cần duyệt mesh thực tế và màu/chi tiết cực quang. |

> Mapping và sidecar chỉ cho biết ý định sử dụng, không chứng minh silhouette đúng. Hãy duyệt từng GLB trong preview; nếu sai loài thì bỏ mapping runtime và giữ prompt tương ứng trong backlog.

## Tận dụng asset chưa được map

Các asset dưới đây đã được nối với species trong catalog/runtime. Các loài mới có bộ chỉ số chiến đấu và đã vào các pool gameplay; `gaia-titan.glb` vẫn cần xác nhận quyền sử dụng trước khi phân phối công khai.

| Asset có sẵn | Hướng tận dụng | Trạng thái và prompt/đặc điểm cần giữ |
| --- | --- | --- |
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
