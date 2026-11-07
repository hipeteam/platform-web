# Prompt mesh cho thú chưa có hình riêng

Trên sân, thú chưa có file riêng vẫn dùng mesh Quaternius hoặc KayKit, rồi nhuộm màu hệ. Xương có sẵn trên các file đó. Khung xương thủ công chỉ bù cho mesh chưa có da.

Không tải mesh trò chơi thương mại, và không giải file `.meshy` đóng. Prompt dưới đây dùng để tạo mesh mới. Giấy phép phải là CC0 hoặc CC BY và có ghi tên tác giả. Dán câu mô tả, một dấu cách, rồi hậu tố.

Số mặt đặt trong công cụ, không viết vào prompt. Hunyuan chọn mức mặt thấp nhất, hiện là 50.000. Ô chữ khoảng 500 ký tự. Câu mô tả giữ đủ hình của con thú. Không rút thành cụm từ ngắn.

Sân nhìn từ trên cao, và bệ đá do sân vẽ. Mesh chỉ có con thú, chân chạm mặt đất, không có bệ, đá kê hay đế. Hình nên cùng họ với mesh Quaternius và KayKit. Cần quái chiến: đầu to, thân đặc, một khung đứng yên sẵn đánh. Trọng tâm đổ về trước, ngực hoặc đầu chĩa về phía địch, dáng ba phần tư để thấy cả mặt và hông. Không ngồi nghỉ, không chạy, không dùng `front view`, `A-pose` hay `nose toward the viewer`. Những câu đó ra thú cưng nhìn thẳng. Prompt thú mới không ghi trục mũi (`plus Z`, `minus X`). Sân đo file rồi xoay cho mũi hướng về địch. Câu trục mũi chỉ ghi ở mesh đã có, để lần tạo lại không lệch file đang dùng: `plus Z` là nhìn thẳng camera lúc chưa xoay, `minus Z` là quay lưng, `minus X` là đầu sang trái, `plus X` là đầu sang phải. Dấu hệ là lông, sừng hoặc mai mọc từ thân, không phải icon bay. Con đại diện cho cả nhóm để lông xám, vì màu hệ trên sân chỉ pha nhẹ.

Rắn, lươn và cá nằm bằng bụng, thân là ống tròn, đầu ngẩng lên như sắp đớp. Hạc, cò, diệc, cú, ưng và sẻ đậu, người đổ về trước, cánh cụp, hai chân chạm đất. Bướm, thằn lằn bay và rồng cánh phương Tây lượn lao xuống, cánh xòe ngang, chân co. Câu mô tả của các con bay được ưu tiên hơn chữ `feet planted` trong hậu tố. Hạc, cò và diệc giữ cổ và chân dài. Các con đi bộ còn lại chân ngắn và dày.

Hậu tố chung, thêm vào cuối mọi prompt còn phải tạo:

`Chunky battle creature, big head, solid body, three-quarter combat stance, weight forward, ready to strike, simple shapes, marks grown from the body, no floating icons, feet planted, no base, plain background, no text.`

## Đã có mesh riêng

Không tạo lại. Prompt dưới đây ghi đúng mesh đang dùng, để lần sau không mô tả lệch con đã có.

| Loài | id | File | Prompt đúng mesh |
| --- | --- | --- | --- |
| Tiểu Hỏa Tích | `ember_lizard` | `ember-lizard.glb`, có clip đi | A young fire lizard, big head, four short legs, red scales, flame grown along a curled tail. The nose points toward plus Z. |
| Bạch Hổ | `obsidian_lynx` | `white-tiger.glb` | A white tiger, bold dark stripes, thick chest, four paws, standing three-quarter. The nose points toward plus Z. |
| Kỳ Lân | `cloud_ram` | `qilin.glb` | An eastern qilin, scaled body, mane and whiskers grown from the neck, four hooves, no bat wings. The nose points toward plus X. |
| Chu Tước Bất Tử Điểu | `phoenix_solar` | `phoenix-solar.glb` | A vermilion bird of the south, red and gold plumage, wings and long tail feathers grown from the body. The beak points toward plus X. |
| Tiểu Thủy Quy | `aqua_turtle` | `aqua-turtle.glb` | A small water turtle, thick shell, four short legs, head and tail out. The nose points toward plus Z. |
| Hydra Phong Lôi | `tempest_hydra` | `tempest-hydra.glb` | A storm hydra, several heads on thick necks from one heavy body, low stance. The heads point toward plus Z. |
| Tiểu Linh Hồ | `fox_spirit` | `fox-spirit.glb` | A young fox, pointed ears, four paws, exactly one bushy tail. The nose points toward minus X. |
| Ngọc Thố | `rabbit_moon` | `rabbit-moon.glb` | A moon rabbit, long ears, round body, jade spots grown in the fur, four feet. The nose points toward minus X. |
| Hạc Vầng | `halo_crane` | `halo-crane.glb` | A crane, long neck, long legs, wings folded, standing. The head points toward minus X. |
| Thiềm Thán | `peat_toad` | `peat-toad.glb` | A sitting toad, wide mouth, squat body, four feet. The snout points toward plus Z. |
| Cá Sấu Lầy | `fen_crocodile` | `fen-crocodile.glb` | A marsh crocodile, long snout, long tail, four short legs, low body. The snout points toward minus X. |
| Đuối San Hô | `coral_manta` | `coral-manta.glb` | A manta ray, wide side fins, thin tail, body as a flat diamond. The snout points toward plus Z. |
| Sư Tử Bình Minh | `dawn_lion` | `dawn-lion.glb` | A standing lion, huge mane grown from the neck, four paws, tan and gold hide. The nose points toward plus Z. |
| Mầm Xanh Thảo Mộc | `seed_sprout` | `seed-sprout.glb` | A standing sprout, round thick body, two leaves on one stem from the head, root feet, a face on the body, not a mushroom. The face points toward plus Z. |
| Viễn Cổ Bạo Long | `rex_primordial` | `rex-primordial.glb` | A bulky tyrant lizard lunging, huge head lowered, tiny arms, stone plates down the back, two thick legs, jaws open. The nose points toward plus X. |
| Cự Thảo Nụ Hoa | `bloom_beast` | `bloom-beast.glb` | A bloom beast braced low, thick flower torso, pink blossoms and leaves grown from the body, root feet, not yet a tree. The face points toward plus Z. |
| Long Cực Quang | `aurora_wyrm` | `aurora-wyrm.glb` | A long wyrm coiled low, round body in a striking S, head raised, blue-grey scales, gold rings grown in the scales, no wings and no feet. The head points toward plus Z. |

## Chỉ đổi màu

Cùng một hình, khác hệ. Không tạo mesh mới, và không ghi trục mũi riêng. File dùng chung giữ hướng đã đo: `rabbit-moon.glb`, `fox-spirit.glb` và `halo-crane.glb` là minus X, `phoenix.glb` là minus Z. `Fox.gltf`, `Wolf.gltf`, `Bull.gltf`, `dragon.glb`, `turtle.glb`, `Deer.gltf`, `aqua-turtle.glb`, `seed-sprout.glb` và `raptor.glb` là plus Z. File không có trong bảng xoay thì mũi đang là plus Z. Hải Ba Linh Quy và Huyền Vũ vẫn cần hình khác vì mai sóng và rắn không phải cùng một con rùa đổi màu.

| Loài | id | Dùng hình của |
| --- | --- | --- |
| Hồ Mây | `nimbus_fox` | cáo một đuôi, `fox-spirit.glb` |
| Hồ Lấp | `gleam_fox` | cáo một đuôi, `fox-spirit.glb` |
| Phong Thố | `gale_hare` | thỏ, `rabbit-moon.glb` |
| Quang Thố | `lumen_hare` | thỏ, `rabbit-moon.glb` |
| Chiến Thố Hộ Vệ | `rabbit_battle` | thỏ có xương, `qm-Bunny.gltf`, dấu lá vai |
| Nguyệt Cung Tiên Thố | `rabbit_celestial` | thỏ có xương, `qm-Bunny.gltf`, vòng cổ |
| Phong Quy | `gale_tortoise` | rùa, `aqua-turtle.glb` |
| Thiềm Băng | `glacier_toad` | cóc, `peat-toad.glb` |
| Dơi Hắc Vũ | `dusk_bat` | dơi, `bat.glb` |
| Dơi Muội | `soot_bat` | dơi, `bat.glb` |
| Lộc Sấm | `thunder_stag` | hươu, `Stag.gltf` |
| Lộc Giáp Gai | `thorn_stag` | hươu, `Stag.gltf` |
| Lộc Nguyệt Thực | `eclipse_stag` | hươu, `Stag.gltf` |
| Nha Cực Quang | `aurora_elk` | nai, `Deer.gltf` |
| Lang Rách | `rift_wolf` | sói, `Wolf.gltf` |
| Ám Ảnh Ma Lang | `aberrant_wolf` | sói, `Wolf.gltf` |
| Cua Xỉ | `slag_crab` | cua, `qm-Crab.glb` |
| Ám Ngưu | `umbral_ox` | bò, `Cow.gltf` |
| Tuyết Ngưu | `frost_bison` | bò, `Bull.gltf` |
| Quang Ngưu Khiên | `halo_bison` | bò, `Bull.gltf` |
| Nham Bọt | `pumice_golem` | nham ma, `qm-Goleling.gltf` |
| Phù Văn Nham Ma | `golem_rune` | nham ma, `qm-Goleling.gltf` |
| Thạch Anh Ma | `quartz_golem` | nham ma, `qm-Goleling.gltf` |
| Lam Thạch Slime | `slime_hydro` | slime, `slime.glb` |
| Băng Tinh Ma Slime | `slime_crystal` | slime, `slime.glb` |
| Ám Tế | `shade_priest` | slime, `slime.glb` |
| Sương Tế | `rime_priest` | slime, `slime.glb` |
| Đèn Sương | `frost_lantern` | slime, `slime.glb` |
| Tật Phong Raptor | `raptor_ancient` | raptor, `raptor.glb` |
| Hạc Chạng | `dusk_crane` | hạc, `halo-crane.glb` |
| Đuối Đỉa | `leech_ray` | đuối, `coral-manta.glb` |
| Đuối Đước | `mangrove_ray` | đuối, `coral-manta.glb` |
| Băng Phong Raptor | `raptor_frost` | raptor, `raptor.glb` |

## Làm một con, các con cùng loài chỉ đổi màu

Tạo đúng một mesh cho cả nhóm. Con còn lại không prompt riêng.

| Tạo con này | id | Con chỉ đổi màu |
| --- | --- | --- |
| Cốc Hồng | `flare_ibis` | Cốc Bình Minh `dawn_ibis` |
| Cú Sương Lam | `mist_owl` | Cú Mưa Đá `hail_owl` |
| Thạch Trư | `granite_boar` | Trư Nham `magma_boar` |
| Bướm Ozone | `ozone_moth` | Bướm Hư `void_moth`, Bướm Lăng Kính `prism_moth`, Bướm Sương `dew_moth` |
| Kỳ Nhông Bùn | `bog_newt` | Kỳ Nhông Tro Hồng `cinder_newt` |
| Ly Bão | `storm_lynx` | Phong Ly Nanh `zephyr_lynx` |

Prompt của con đại diện nằm ở các mục phía dưới.

## Mythic, dạng cuối

Chu Tước, Hydra Phong Lôi và Viễn Cổ Bạo Long đã có file riêng.

### Hư Không Siêu Thần (`void_emperor`)

Đang dùng `aberrant.glb`, thêm hai vòng vai. Khác Nữ Hoàng Nhật Thực.

`A bulky void beast, one pale mask face, broken rings grown from the shoulders, thick arms reaching forward, dark violet hide.`

### Viễn Cổ Bạo Long (`rex_primordial`)

Đang dùng `rex-primordial.glb`. Hai raptor hệ Phong và Băng vẫn chỉ đổi màu trên `raptor.glb`, không tạo lại.

`A bulky tyrant lizard, huge head lowered, tiny arms, stone plates down the back, lunging on two thick legs, jaws open, ochre and slate.`

## Legendary, dạng cuối

Sư Tử Bình Minh, Bạch Hổ và Kỳ Lân đã có mesh riêng. Không tạo lại. Con chưa có hình riêng không giữ Huyền Thoại. Dòng hồ dừng ở Tam Vĩ Hỏa Hồ.

## Epic, dạng cuối

Câu trong bảng là phần mô tả. Dán mô tả rồi hậu tố ở đầu file. Long Cực Quang đã có `aurora-wyrm.glb`, không tạo lại.

| Loài | id | Đang dùng | Prompt |
| --- | --- | --- | --- |
| Bạo Chúa Caldera | `caldera_tyrant` | `dragon.glb` | A bulky volcanic dragon, horns grown from the skull, lava cracks in the hide, four thick legs braced, broad chest, no wings. |
| Hắc Hỏa Thần Long | `inferno_dragon` | `dragon.glb` | A bulky western dragon lunging, large wings half open from the shoulders, red cracks in the chest, four thick legs braced, not an eastern serpent. |
| Khởi Nguyên Long Thần | `sky_dragon` | `dragon.glb` | A bulky eastern sky dragon, cloud mane grown from the neck, long whiskers, pale gold scales, four thick legs braced, no bat wings. |
| Nguyệt Cung Tiên Thố | `rabbit_celestial` | `qm-Bunny.gltf` | A bulky moon rabbit standing to strike, long ears, round body, a jade ring grown at the neck, four feet. |
| Nữ Hoàng Nhật Thực | `eclipse_empress` | `demon.glb` | A bulky two-leg beast leaning forward, dark feathers, wings folded as a cape, a black ring grown behind the head. |

## Rare, dạng cuối

| Loài | id | Đang dùng | Prompt |
| --- | --- | --- | --- |
| Ám Xà Ảnh | `shade_naga` | `dragon.glb` | A bulky naga reared up, cobra hood flared, thick serpent torso, tail planted, dark violet scales, ready to strike, no wings. |
| Tam Vĩ Hỏa Hồ | `fox_flame` | `Fox.gltf` | A fire fox crouched, exactly three tails, four paws, weight forward, red and gold. |
| Bạch Trạch | `aether_fox` | `Fox.gltf` | A bulky white fox crouched, extra eyes grown on the brow, four paws, long tail, weight forward. |
| Cốc Hồng | `flare_ibis` | `qm-Bird.glb` | An ibis leaning forward, long curved beak aimed ahead, long neck, long legs, wings folded into the body, plain grey. |
| Cú Sương Lam | `mist_owl` | `qm-Birb.gltf` | A bulky owl leaning forward, wide face, short neck, wings folded into the body, two thick feet, plain grey. |
| Diệc Sậy | `reed_heron` | `qm-Bird.glb` | A heron leaning forward, long straight beak aimed ahead, long neck, long legs, wings folded into the body, plain grey. |
| Hắc Nham Viên | `basalt_ape` | `qm-Yeti.gltf` | A bulky ape braced on all fours, black stone skin, lava cracks, broad chest, weight forward. |
| Hồn Đầm | `mire_wisp` | `qm-Ghost.gltf` | A small round lantern beast braced, short feet, green flame inside the body, not a ghost sheet. |
| Huyền Vũ Thần Pháo | `leviathan_cannon` | `turtle.glb` | A bulky black tortoise, fortress shell, bronze ridges, a serpent neck rising to strike from the shell, four thick legs braced. |
| Kính Lý | `mirror_carp` | `qm-Fish.gltf` | A mirror carp on its belly, head raised to strike, fins out to the sides, not on edge. |
| Kỳ Nhông Bùn | `bog_newt` | `qm-Dino.gltf` | A small newt crouched, four short legs, frilled gills on the head, plain grey skin, not a dinosaur. |
| Lôi Đình Cuồng Thú | `thunder_monarch` | `qm-Cat.gltf` | A bulky horned great cat crouched, storm mane, four paws, chest high, weight forward, not a rabbit. |
| Lôi Ưng Dương | `volt_osprey` | `qm-Birb.gltf` | A bulky osprey leaning forward, hooked beak, wings folded into the body, two thick feet, white and gold. |
| Ly Bão | `storm_lynx` | `qm-Cat.gltf` | A bulky lynx crouched, tufted ears, short tail, four paws, plain grey fur, weight forward, not a wolf. |
| Bướm Ozone | `ozone_moth` | `qm-Armabee.gltf` | A moth hovering and pitching down, four wings spread sideways, legs tucked, thick torso, plain grey, wings not straight up. |
| Thanh Vũ Ưng | `gale_falcon` | `qm-Birb.gltf` | A bulky falcon leaning forward, sharp beak aimed ahead, wings folded into the body, two thick feet, plain grey. |
| Thủy Tể Đầm | `marsh_leviathan` | `fen-crocodile.glb` | A bulky marsh beast lunging, long round crocodile body, four short legs braced, heavy jaws open, not a turtle. |
| Trư Tiên Gai | `quill_porcupine` | `qm-SpikyBlob.gltf` | A bulky quill beast braced, long quills grown from the back, four legs, clear face. |
| Vạn Cổ Thụ Thần | `gaia_titan` | `qm-MushroomKing.gltf` | A bulky tree titan braced, trunk torso, root feet, canopy shoulders, a face in the bark, not a mushroom. |
| Xà Bùn | `silt_serpent` | `dragon.glb` | A mud serpent coiled low, round body in a striking S, head raised, mud-brown scales, no wings. |
| Xà Long Lốc Xoáy | `storm_serpent` | `dragon.glb` | A storm serpent hovering and pitching down to strike, round body in a low S in the air, cloud mane along the spine, no wings and not lying on the ground. |

## Common, dạng cuối

| Loài | id | Đang dùng | Prompt |
| --- | --- | --- | --- |
| Băng Điêu | `rime_weasel` | `Fox.gltf` | A weasel crouched, long round body, four short legs, head forward, white fur, not a fox. |
| Bọ Ba Thùy | `obsidian_crab` | `qm-Crab.glb` | A bulky trilobite braced, thick shell, many short legs, not a crab and not a flat plate. |
| Bọ Tê Giáp Thạch | `iron_beetle` | `qm-Goleling.gltf` | A bulky stone beetle braced, one horn grown from the head, thick shell, six short legs, not a golem. |
| Dực Long | `iron_owl` | `phoenix.glb` | A prehistoric flying lizard pitching down, wide flat wings spread sideways, long beak, hovering, legs tucked, no owl face and not a bird. |
| Hổ Răng Kiếm | `snow_lynx` | `qm-Cat.gltf` | A bulky saber-toothed cat crouched, two long fangs, four paws, white fur, weight forward, not a wolf. |
| Hỏa Tinh Lò | `cinder_hawk` | `demon.glb` | A compact fire spirit leaning forward, hooked beak, ember wings folded into the body, two thick feet, not a songbird and not a demon. |
| Lươn Tia | `spark_eel` | `qm-Fish.gltf` | A spark eel coiled low, round body in a striking S, head raised, yellow bands, no fins standing up. |
| Mamút Lông | `polar_bear` | `Bull.gltf` | A bulky woolly mammoth braced, curved tusks lowered, thick shaggy body, four feet, not a bull. |
| Nhảy Tro | `ash_hopper` | `qm-Bunny.gltf` | An ash hopper crouched to leap, long legs, thick body, charcoal fur, not a rabbit. |
| Sên Rêu | `moss_slug` | `slime.glb` | A moss slug braced, low round body, eyestalks on the head aimed forward, not a slime ball. |
| Thạch Trư | `granite_boar` | `Bull.gltf` | A bulky boar lunging, short tusks lowered, thick body, four hooves, plain grey hide, not a bull. |
| Tước Tĩnh Điện | `static_finch` | `qm-Birb.gltf` | A compact finch leaning forward, big head, thick beak aimed ahead, wings folded into the body, jagged feather crest, yellow and cream. |

## Dạng giữa

Chỉ làm khi dạng cuối của cùng dòng đã có mesh, và hình cuối khác hình đầu. Cùng hậu tố.

| Loài | id | Tiến hóa thành | Đang dùng | Prompt |
| --- | --- | --- | --- | --- |
| Cự Thảo Nụ Hoa | `bloom_beast` | `gaia_titan` | `bloom-beast.glb` | A bloom beast braced, thick flower torso, root feet, not yet a tree. |
| Hải Ba Linh Quy | `tidal_tortoise` | `leviathan_cannon` | `turtle.glb` | A tidal tortoise braced, thick shell with wave ridges, four feet, no serpent yet. |
| Hỏa Khủng Long | `flame_raptor` | `inferno_dragon` | `raptor.glb` | A young fire raptor lunging, short wings half open, two thick legs, red scales. |
| Lôi Điện Thử | `spark_rodent` | `thunder_monarch` | `qm-Bunny.gltf` | A small rodent crouched, four feet, spark marks in the cheek fur, weight forward, not a rabbit. |
