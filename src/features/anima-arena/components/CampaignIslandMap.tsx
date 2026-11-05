import { useEffect, useState } from 'react';
import { Box, ButtonBase, Chip, Stack, Typography } from '@mui/material';
import { Check, LockOutlined, PlaceOutlined } from '@mui/icons-material';

export interface CampaignMapNode {
  id: number;
  shortLabel: string;
  title: string;
  theme: 'forest' | 'ocean' | 'volcano' | 'void';
  rewardGold: number;
  rewardGems: number;
}

interface CampaignIslandMapProps {
  nodes: CampaignMapNode[];
  selectedNodeId: number;
  unlockedThroughId: number;
  onSelectNode: (nodeId: number) => void;
}

const regions = [
  { name: 'Đảo Khởi Nguyên', caption: 'Rừng ven biển', color: '#91ad72', land: '#526f50', shore: '#80906a' },
  { name: 'Cao Nguyên Cổ', caption: 'Vách đá và suối', color: '#d0ad76', land: '#78694f', shore: '#a08860' },
  { name: 'Rừng Ngàn Năm', caption: 'Thung lũng hộ vệ', color: '#8fae91', land: '#49675c', shore: '#729078' },
  { name: 'Vực Thẳm Cuối Trời', caption: 'Miệng núi lửa', color: '#b8a6bd', land: '#625e6d', shore: '#8c7f83' },
];

const desktopPoints = [
  { x: 13, y: 66 }, { x: 24, y: 52 }, { x: 36, y: 30 }, { x: 47, y: 44 },
  { x: 58, y: 65 }, { x: 69, y: 52 }, { x: 80, y: 28 }, { x: 91, y: 42 },
];
const mobilePoints = [
  { x: 26, y: 91 }, { x: 53, y: 82 }, { x: 71, y: 68 }, { x: 51, y: 59 },
  { x: 25, y: 45 }, { x: 48, y: 36 }, { x: 73, y: 21 }, { x: 50, y: 10 },
];

const CampaignIslandMap = ({ nodes, selectedNodeId, unlockedThroughId, onSelectNode }: CampaignIslandMapProps) => {
  const [previewedNodeId, setPreviewedNodeId] = useState(selectedNodeId);
  useEffect(() => setPreviewedNodeId(selectedNodeId), [selectedNodeId]);

  const selected = nodes.find((node) => node.id === previewedNodeId) ?? nodes[0];
  const selectedRegion = selected ? regions[Math.floor(selected.id / 2)] : regions[0];

  return (
    <Box component="section" aria-labelledby="campaign-map-title" sx={{ mb: 2, color: '#e9eee3' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} gap={1} sx={{ mb: 1.5 }}>
        <Box>
          <Typography id="campaign-map-title" variant="h5" fontWeight={900} sx={{ letterSpacing: '-0.02em' }}>
            Bản đồ hành trình
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.35, color: '#aebaae' }}>
            Chọn một điểm đã mở để xem thử thách và phần thưởng.
          </Typography>
        </Box>
        <Chip
          icon={<PlaceOutlined />}
          label={`Chặng ${previewedNodeId + 1} / ${nodes.length}`}
          size="small"
          sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' }, color: '#e4eadc', bgcolor: 'rgba(126, 147, 102, 0.24)' }}
        />
      </Stack>

      <Box
        sx={{
          position: 'relative',
          width: '100%',
          overflow: 'hidden',
          maxWidth: { sm: 1140 },
          mx: 'auto',
          aspectRatio: { xs: '420 / 900', sm: '1000 / 560' },
          minHeight: { xs: 500, sm: 400 },
          maxHeight: { xs: 760, sm: 640 },
          border: '1px solid rgba(189, 205, 173, 0.2)',
          borderRadius: 3,
          bgcolor: '#294442',
          isolation: 'isolate',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
          className="campaign-map-desktop"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
          <g>
            <path d="M130 360 C220 265 270 350 365 170 S510 335 585 365 S730 315 805 155 S895 250 925 235" fill="none" stroke="#c6b887" strokeWidth="5" strokeDasharray="2 15" strokeLinecap="round" opacity=".9" />
            <path d="M45 370 C55 315 120 283 196 300 C238 310 260 355 245 408 C225 468 137 480 76 447 C42 428 29 398 45 370Z" fill="#80906a" />
            <path d="M55 360 C72 325 127 304 189 315 C220 324 239 362 226 403 C206 446 140 459 85 434 C56 419 42 391 55 360Z" fill="#526f50" />
            <path d="M292 143 C330 103 389 94 436 123 C476 148 489 198 465 240 C436 284 365 279 321 250 C284 226 267 178 292 143Z" fill="#a08860" />
            <path d="M311 148 C345 118 387 111 423 132 C455 153 466 190 445 223 C416 256 365 255 330 232 C300 210 291 174 311 148Z" fill="#78694f" />
            <path d="M504 345 C526 299 589 290 646 314 C695 335 717 380 697 423 C670 470 593 478 540 450 C500 429 484 384 504 345Z" fill="#729078" />
            <path d="M520 345 C542 312 589 306 635 324 C674 340 693 378 675 414 C649 450 595 457 549 435 C515 417 503 378 520 345Z" fill="#49675c" />
            <path d="M756 126 C787 88 845 87 894 114 C941 140 957 186 936 227 C912 271 845 281 795 255 C754 234 733 167 756 126Z" fill="#8c7f83" />
            <path d="M775 131 C805 104 846 101 883 122 C920 143 938 180 919 213 C895 248 850 255 808 236 C775 220 758 165 775 131Z" fill="#625e6d" />
            <g fill="#91ad72"><path d="M94 353l18-43 18 43z"/><path d="M151 390l20-49 20 49z"/><path d="M194 363l13-32 13 32z"/></g>
            <g fill="#8fae91"><path d="M554 366l20-47 20 47z"/><path d="M612 400l19-45 19 45z"/><path d="M652 369l14-34 14 34z"/></g>
            <g fill="#c8b18a"><path d="M338 194l31-63 31 63z"/><path d="M380 203l24-47 24 47z"/></g>
            <path d="M830 180c0-20 15-35 35-35s35 15 35 35c0 24-35 54-35 54s-35-30-35-54z" fill="#b97855"/><ellipse cx="865" cy="178" rx="18" ry="12" fill="#34383b"/>
            <g fill="#e4d5a0" opacity=".55"><circle cx="248" cy="181" r="3"/><circle cx="484" cy="260" r="2"/><circle cx="726" cy="320" r="3"/><circle cx="975" cy="360" r="2"/></g>
            <g fill="#e0d6b6" fontFamily="sans-serif" fontSize="15" fontWeight="700" opacity=".9">
              <text x="54" y="474">KHỞI NGUYÊN</text><text x="304" y="291">CAO NGUYÊN CỔ</text>
              <text x="510" y="472">RỪNG NGÀN NĂM</text><text x="776" y="285">VỰC THẲM</text>
            </g>
          </g>
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 420 900"
          preserveAspectRatio="none"
          className="campaign-map-mobile"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
            <path d="M109 819 C170 790 262 800 223 738 C187 697 347 651 298 612 C253 574 155 569 214 531 C268 496 49 449 105 405 C160 361 255 356 202 324 C151 293 355 231 307 189 C260 147 137 152 210 90" fill="none" stroke="#c6b887" strokeWidth="5" strokeDasharray="2 15" strokeLinecap="round" opacity=".9" />
            <path d="M25 725 C42 666 104 650 169 670 C231 689 254 746 225 791 C195 835 116 846 59 816 C29 800 14 759 25 725Z" fill="#80906a"/><path d="M40 725 C56 685 110 671 163 688 C210 703 227 747 205 783 C178 819 118 827 70 802 C42 787 29 752 40 725Z" fill="#526f50"/>
            <path d="M204 539 C228 487 291 474 352 494 C413 516 432 568 400 609 C369 652 294 661 241 633 C206 613 189 576 204 539Z" fill="#a08860"/><path d="M220 541 C244 504 294 492 344 509 C389 524 408 566 380 597 C350 632 298 639 255 618 C224 602 209 569 220 541Z" fill="#78694f"/>
            <path d="M23 354 C42 300 104 283 169 302 C228 320 250 371 220 413 C190 456 116 464 62 438 C27 421 9 387 23 354Z" fill="#729078"/><path d="M39 354 C57 315 108 302 160 317 C206 330 224 371 198 402 C170 437 118 443 74 422 C42 407 27 380 39 354Z" fill="#49675c"/>
            <path d="M204 120 C230 71 294 58 355 80 C414 101 432 151 400 192 C368 234 294 241 242 215 C208 197 189 157 204 120Z" fill="#8c7f83"/><path d="M220 120 C245 86 295 75 346 94 C390 110 409 150 380 181 C351 215 298 221 256 201 C224 185 209 148 220 120Z" fill="#625e6d"/>
            <g fill="#91ad72"><path d="M75 753l18-43 18 43z"/><path d="M143 778l20-49 20 49z"/></g><g fill="#c8b18a"><path d="M265 578l31-63 31 63z"/><path d="M324 590l24-47 24 47z"/></g><g fill="#8fae91"><path d="M73 384l20-47 20 47z"/><path d="M146 405l19-45 19 45z"/></g>
            <path d="M287 145c0-20 15-35 35-35s35 15 35 35c0 24-35 54-35 54s-35-30-35-54z" fill="#b97855"/><ellipse cx="322" cy="143" rx="18" ry="12" fill="#34383b"/>
            <g fill="#e0d6b6" fontFamily="sans-serif" fontSize="12" fontWeight="700" opacity=".9">
              <text x="34" y="850">KHỞI NGUYÊN</text><text x="226" y="654">CAO NGUYÊN CỔ</text>
              <text x="27" y="460">RỪNG NGÀN NĂM</text><text x="215" y="238">VỰC THẲM</text>
            </g>
        </svg>

        {nodes.map((node, index) => {
          const unlocked = node.id <= unlockedThroughId;
          const completed = node.id < unlockedThroughId;
          const selectedNode = node.id === selectedNodeId;
          const previewedNode = node.id === previewedNodeId;
          const point = desktopPoints[index] ?? { x: 50, y: 50 };
          const mobilePoint = mobilePoints[index] ?? point;
          return (
            <ButtonBase
              key={node.id}
              className="campaign-map-node"
              onClick={() => {
                setPreviewedNodeId(node.id);
                onSelectNode(node.id);
              }}
              aria-current={selectedNode ? 'step' : undefined}
              aria-label={`${node.title}. ${node.id === previewedNodeId ? 'Đang xem. ' : ''}${completed ? 'Đã hoàn thành, có thể chơi lại.' : unlocked ? 'Chặng kế tiếp đã mở.' : `Đang khóa, cần hoàn thành chặng ${node.id} trước.`}`}
              sx={{
                position: 'absolute',
                left: { xs: `${mobilePoint.x}%`, sm: `${point.x}%` },
                top: { xs: `${mobilePoint.y}%`, sm: `${point.y}%` },
                zIndex: selectedNode ? 3 : 2,
                width: { xs: 42, sm: 46 },
                height: { xs: 42, sm: 46 },
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
                border: previewedNode ? '3px solid #f0dc9d' : '2px solid rgba(238, 235, 211, .85)',
                bgcolor: previewedNode ? '#8d7046' : unlocked ? '#455c45' : '#41484a',
                boxShadow: previewedNode ? '0 3px 0 #514936' : '0 2px 0 rgba(22, 35, 34, .55)',
                '&.Mui-focusVisible': { outline: '3px solid #fff2bb', outlineOffset: 4 },
                color: unlocked ? '#fbf5df' : '#d5d4c8',
                opacity: unlocked ? 1 : 0.9,
              }}
            >
              <Stack alignItems="center" spacing={-0.55}>
                {unlocked ? completed ? <Check sx={{ fontSize: 15 }} /> : <PlaceOutlined sx={{ fontSize: 15 }} /> : <LockOutlined sx={{ fontSize: 14 }} />}
                <Typography component="span" sx={{ fontSize: 10, fontWeight: 900, lineHeight: 1 }}>
                  {node.id + 1}
                </Typography>
              </Stack>
            </ButtonBase>
          );
        })}

      </Box>

      {selected && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
          gap={1.25}
          sx={{ mt: 1.25, px: { xs: 0.25, sm: 0.5 } }}
          aria-live="polite"
        >
          <Box>
            <Typography variant="caption" sx={{ display: 'block', color: '#aab998', fontWeight: 800 }}>
              {selectedRegion.name} · {selectedRegion.caption}
            </Typography>
            <Typography variant="subtitle1" fontWeight={900}>{selected.title}</Typography>
            <Typography variant="body2" sx={{ color: '#acb9ad' }}>
            {selected.id > unlockedThroughId
              ? `Chặng đang khóa · Hoàn thành chặng ${selected.id} để mở lối đi tiếp.`
              : selected.id === nodes.length - 1
                ? 'Thủ lĩnh cuối hành trình'
                : `Thưởng lần thắng: ${selected.rewardGold} vàng · ${selected.rewardGems} ngọc`}
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: '#a6b3a7', maxWidth: 300 }}>
            {selected.id <= unlockedThroughId
              ? 'Đội hình và nút bắt đầu trận ở ngay bên dưới bản đồ.'
              : 'Điểm khóa chỉ xem trước; trận hiện tại không thay đổi.'}
          </Typography>
        </Stack>
      )}

      <Box component="style">{`
        .campaign-map-mobile { display: block; }
        .campaign-map-desktop { display: none; }
        @media (min-width: 600px) {
          .campaign-map-mobile { display: none; }
          .campaign-map-desktop { display: block; }
        }
      `}</Box>
    </Box>
  );
};

export default CampaignIslandMap;
