import type { BeastSpeciesDef } from '../types/beast.types';
import { passiveCombatLine } from './passiveTraitEngine';

/** One in-world line per later-season species. The catalog field still holds the design note. */
const DEX: Record<string, { lore: string; passive?: string }> = {
  bog_newt: { lore: 'Kỳ nhông này thở dưới lớp bùn đầm và để lại vết nước trên mọi thứ nó phun trúng.' },
  peat_toad: { lore: 'Thiềm than nằm trên than bùn, mai nặng đến mức cả bầy đứng sau nó.' },
  reed_heron: { lore: 'Diệc sậy đứng yên giữa gió đầm, mỏ chỉ hạ khi muốn khóa một con mồi.' },
  leech_ray: { lore: 'Cá đuối dị biến có thân dẹt và vây ngực rộng, lướt sát mặt đầm rồi bám hút dưới bụng thú lớn.' },
  moss_slug: { lore: 'Sên rêu bò trên rễ đước. Nhớt của nó gột lớp bùn bám trên đồng loại.' },
  fen_crocodile: { lore: 'Cá sấu lầy ngậm than trong hàm và chỉ nổi khi mặt nước đứng im.' },
  mire_wisp: { lore: 'Hồn đầm là lửa xanh lạc trên mặt lầy, dụ kẻ lạ đi vòng cho đến khi lún.' },
  silt_serpent: { lore: 'Xà bùn trườn theo mạch nước lắng. Vảy nó mang phù sa từ cửa đầm vào sâu.' },
  marsh_leviathan: { lore: 'Thủy tể đầm mang mai rêu. Khi nó nổi, cả lối vào đầm bị che.' },
  ash_hopper: { lore: 'Nhảy tro băng qua vỏ núi lửa còn nóng, mỗi cú nhảy để lại dấu chân than.' },
  slag_crab: { lore: 'Cua xỉ kẹp quặng chưa nguội. Mai nó rộng và dẹt, không giống mai rùa nước.' },
  cinder_hawk: { lore: 'Hỏa tinh trú trong miệng núi. Nó là linh lửa, không phải chim và không phải golem.' },
  magma_boar: { lore: 'Trư nham húc thẳng vào vách lò. Nanh nó luôn đỏ.' },
  soot_bat: { lore: 'Dơi muội treo trong hang khói. Cánh cụp, khác hẳn bướm xòe ngang.' },
  pumice_golem: { lore: 'Nham bọt là đá bọt biết đi, tay rỗng và nhẹ hơn mọi golem trong lò.' },
  flare_ibis: { lore: 'Cốc hồng là linh thú của miệng lò. Phụng của bộ tứ vẫn là Chu Tước.' },
  caldera_tyrant: { lore: 'Bạo chúa caldera nằm trên miệng núi. Da nó trả lại một phần đòn vừa chịu.' },
  nimbus_fox: { lore: 'Hồ mây chạy trên tầng mây thấp. Đuôi nó kéo tĩnh điện trước cơn sấm.' },
  hail_owl: { lore: 'Cú mưa đá đậu thấp và tròn, mắt mở giữa bão.' },
  thunder_stag: { lore: 'Lộc sấm đứng cao hơn cả lynx. Gạc nó hứng tia trước khi tia chạm đất.' },
  spark_eel: { lore: 'Lươn tia là một sợi điện sống trong mưa, quấn mồi rồi mới phóng.' },
  cloud_ram: { lore: 'Kỳ Lân là lân quang của bộ long, lân, quy, phụng. Móng nó khập trên cầu mây trước khi sấm nổ.' },
  ozone_moth: { lore: 'Bướm ozone xòe cánh ngang thành một vệt tím, không treo ngược như dơi.' },
  storm_lynx: { lore: 'Ly bão rình thấp dưới bụng mây, thân dài và sát đất.' },
  tempest_hydra: { lore: 'Hydra phong lôi là trùm vùng sấm. Nhiều cổ của nó chia một tia thành nhiều hướng.' },
  glacier_toad: { lore: 'Thiềm băng ngồi trên tảng ở cửa cực quang. Mai nó là tường đầu của đàn sáng.' },
  rime_priest: { lore: 'Sương tế rung chuông đá. Sương từ chuông gột vết bỏng trên đàn băng.' },
  frost_bison: { lore: 'Tuyết ngưu là linh thú của đàn sáng. Vai rộng, sừng băng, đứng sau mamút.' },
  polar_bear: { lore: 'Mamút lông đi trên băng hà. Ngà húc, vai nặng hơn bò tuyết.' },
  snow_lynx: { lore: 'Hổ răng kiếm săn trên băng hà. Nanh dài, vai nặng, không phải miêu tuyết.' },
  lumen_hare: { lore: 'Thỏ quang nhảy trên lớp sáng mỏng. Nhịp nhảy của nó kéo cả đội đi nhanh hơn.' },
  aurora_elk: { lore: 'Hươu cực quang là linh thú của đàn sáng. Gạc cao phát một tia trước khi đàn tiến.' },
  gleam_fox: { lore: 'Hồ đuôi gương săn trong rạng cực quang, thân thon chứ không phải dáng nai.' },
  halo_crane: { lore: 'Hạc vầng là chim thần của cực quang. Cổ dài, chân cao, khóa đường bay.' },
  dawn_ibis: { lore: 'Cốc bình minh là linh thú của đàn sáng. Nó mổ theo nhịp rạng, không đứng vào bộ tứ.' },
  frost_lantern: { lore: 'Đèn sương treo giữa bão tuyết. Ánh của nó đánh dấu con mồi cho đàn băng.' },
  aurora_wyrm: { lore: 'Rồng ráng là trùm cực quang. Màn sáng của nó che cả đàn phía sau.' },
  umbral_ox: { lore: 'Ám ngưu là linh thú của đàn đêm. Vai ngang, sừng cụp, tường trước hoàng hậu.' },
  void_moth: { lore: 'Bướm hư không xòe cánh thành một mặt phẳng tối, không treo như dơi muội.' },
  shade_priest: { lore: 'Tế đêm giữ màn sau bò bóng. Bóng của tế gột những vết sáng dính trên đàn.' },
  rift_wolf: { lore: 'Sói khe đi bằng sét, không bằng bóng. Da khe trả lại một phần đòn cận chiến.' },
  dusk_crane: { lore: 'Sếu chạng vạng cổ dài giữa nhật thực, mỏ chỉ xuống lúc đường về bị cắt.' },
  eclipse_stag: { lore: 'Hươu nhật thực cao và mảnh. Nó chắn gió cho đàn đêm phía sau.' },
  gale_tortoise: { lore: 'Rùa cuồng phong rút vào mai khi gió nhật thực đổi chiều.' },
  quartz_golem: { lore: 'Golem thạch anh đứng trong mạch đất. Nó bắn mảnh thạch anh chứ không húc.' },
  iron_owl: { lore: 'Dực long là thằn lằn bay thời cổ. Cánh đá xòe ngang, quạt bụi cho đồng đội.' },
  mangrove_ray: { lore: 'Cá đuối rừng đước lướt giữa rễ với vây ngực rộng như tán lá, quạt nước đục vào kẻ cắt qua bìa đầm.' },
  aether_fox: { lore: 'Bạch Trạch báo điềm bằng một dấu sáng. Nó không phải hồ ly thứ bảy.' },
  obsidian_crab: { lore: 'Bọ ba thùy nằm sát đáy biển cổ. Mai dẹt hơn cua xỉ, không có gọng.' },
  eclipse_empress: { lore: 'Hoàng hậu nhật thực giữ màn cuối. Đàn đêm đứng được là vì màn đó chưa rách.' },
  ember_parrot: { lore: 'Vẹt mỏ lửa rỉa than ở rìa lò rồi lao qua tuyến sau, để lại vệt lông nóng trên đường bay.' },
  bone_sentinel: { lore: 'Cốt binh hắc giáp canh lối mộ. Khi khiên xương dựng lên, cả đàn có thời gian lấy lại thế đứng.' },
  spore_mushnub: { lore: 'Nấm bào tử mọc ở chân rễ ẩm. Bụi mũ nấm làm dịu vết thương và xua lớp độc bám trên đồng đội.' },
  gaia_wisp: { lore: 'Hồn mộc cổ trôi giữa rừng sâu như bóng cây lạc rễ. Nó gọi rễ linh lên khóa bước chân kẻ lạ.' },
  // --- Thỏ Linh ---
  rabbit_moon: { lore: 'Ngọc Thố phàm trần thân hình nhỏ nhắn lanh lợi, hấp thụ linh khí cây cỏ thảo dược để hồi phục sinh lực cho bạn đồng hành.' },
  rabbit_battle: { lore: 'Chiến Thố Hộ Vệ khoác ngọc giáp hộ thân, đứng vững ở tiền tuyến bảo hộ đàn linh thú bằng quyền cước ánh trăng vững vàng.' },
  // --- Dòng Thú Viễn Cổ & Dị Biến ---
  aberrant_wolf: { lore: 'Ám Ảnh Ma Lang là loài sói dị biến cổ xưa ngâm mình trong hắc ám vực sâu, mang sát khí cuồng nộ đoạt mạng con mồi.' },
  void_emperor: { lore: 'Hư Không Siêu Thần là thực thể ma thuật vũ trụ tối cao, đứng trên mọi quy luật sinh học thông thường để cai quản chiều không gian hỗn mang.' },
};

export function speciesLore(species: BeastSpeciesDef): string {
  return DEX[species.id]?.lore ?? species.description;
}

const DESIGN_NOTE = /clone|ô \d|cửa ải|không spam|thiếu trước|cho đội|của đội|mở đội|neo đội/i;

export function speciesPassiveText(species: BeastSpeciesDef): string {
  const combat = passiveCombatLine(species.passiveTrait.id);
  if (combat) return combat;
  const written = DEX[species.id]?.passive;
  if (written) return written;
  const catalog = species.passiveTrait.description;
  if (DESIGN_NOTE.test(catalog)) {
    return `${species.passiveTrait.name} là thói quen của ${species.name}. Đòn có số nằm ở các chiêu.`;
  }
  return catalog;
}
