import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Box, Chip, Dialog, DialogContent, DialogTitle, Tab, Tabs, Typography } from '@mui/material';
import { ELEMENT_CONFIG } from '../services/beastCatalog';
import { ELEMENT_CHART } from '../services/combatDamageEngine';
import { SPIRIT_RUNE_CONFIG } from '../services/beastInventoryService';
import type { BeastElement, SpiritRuneType } from '../types/beast.types';

interface GameGuidelineModalProps {
  open: boolean;
  onClose: () => void;
}

const elements = Object.keys(ELEMENT_CONFIG) as BeastElement[];
const runes = Object.keys(SPIRIT_RUNE_CONFIG) as SpiritRuneType[];

function GuideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ mb: 2.25 }}>
      <Typography variant="subtitle1" fontWeight={900} sx={{ mb: 0.75 }}>{title}</Typography>
      {children}
    </Box>
  );
}

function GuideText({ children }: { children: ReactNode }) {
  return <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>{children}</Typography>;
}

export function GameGuidelineModal({ open, onClose }: GameGuidelineModalProps) {
  const [tab, setTab] = useState(0);
  const elementRows = useMemo(() => elements.map((element) => ({
    element,
    strong: ELEMENT_CHART[element].strongAgainst,
    weak: ELEMENT_CHART[element].weakAgainst,
  })), []);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" scroll="paper" aria-labelledby="trainer-guide-title">
      <DialogTitle id="trainer-guide-title" sx={{ pb: 1, fontWeight: 900 }}>
        Cẩm nang Anima Arena
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        </Typography>
      </DialogTitle>
      <Tabs
        value={tab}
        onChange={(_, value: number) => setTab(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Chủ đề cẩm nang"
        sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label="Khắc hệ" />
        <Tab label="Đội hình" />
        <Tab label="Lượt & kỹ năng" />
        <Tab label="Nuôi & chuẩn bị" />
      </Tabs>
      <DialogContent dividers sx={{ minHeight: 330 }}>
        {tab === 0 && (
          <>
            <GuideSection title="Dùng hệ để chọn mục tiêu">
              <GuideText>
                Hệ khắc tăng 40% sát thương; hệ bị khắc giảm 25%. Kỹ năng cùng hệ với thú được cộng 15% sát thương.
              </GuideText>
            </GuideSection>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
              {elementRows.map(({ element, strong, weak }) => {
                const config = ELEMENT_CONFIG[element];
                return (
                  <Box key={element} sx={{ p: 1.25, border: 1, borderColor: 'divider', borderRadius: 2 }}>
                    <Typography fontWeight={900} sx={{ color: config.color, mb: 0.5 }}>{config.icon} {config.label}</Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      Mạnh hơn: {strong.map((item) => `${ELEMENT_CONFIG[item].icon} ${ELEMENT_CONFIG[item].label}`).join(' · ')}
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      Bị khắc bởi: {weak.map((item) => `${ELEMENT_CONFIG[item].icon} ${ELEMENT_CONFIG[item].label}`).join(' · ')}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </>
        )}

        {tab === 1 && (
          <>
            <GuideSection title="Đội hình">
              <GuideText>Tối đa 4 thú · 4 ô trước, 4 ô sau.</GuideText>
            </GuideSection>
            <GuideSection title="Hàng sau không miễn nhiễm đòn đánh">
              <GuideText>Còn địch ở hàng trước thì đòn đơn bị chặn, trừ Xạ Thủ/Sát Thủ. Khiêu Khích đổi mục tiêu; kỹ năng diện có thể trúng hàng sau.</GuideText>
            </GuideSection>
            <GuideSection title="Gợi ý xếp đội">
              <GuideText>Chống chịu/Đấu Sĩ trước; Hỗ Trợ/Khống Chế/Xạ Thủ sau.</GuideText>
            </GuideSection>
          </>
        )}

        {tab === 2 && (
          <>
            <GuideSection title="Thứ tự hành động">
              <GuideText>Đội có thú nhanh nhất đi trước; trong đội, Tốc độ cao hành động trước.</GuideText>
            </GuideSection>
            <GuideSection title="Năng lượng và kỹ năng">
              <GuideText>
                Thú thường bắt đầu với 1 năng lượng; Khống Chế bắt đầu với 2. Cộng hưởng có thể cộng thêm; tối đa 3. Kỹ năng giá 0 hồi 1 năng lượng.
              </GuideText>
            </GuideSection>
            <GuideSection title="Đọc mục tiêu của kỹ năng">
              <GuideText>Xem phạm vi ghi trên kỹ năng. Kỹ năng giá 3 không mặc định đánh diện.</GuideText>
            </GuideSection>
          </>
        )}

        {tab === 3 && (
          <>
            <GuideSection title="Thân mật">
              <GuideText>Cho ăn +5, vuốt ve +2 thân mật. Thân mật cộng tối đa 10% HP và sát thương.</GuideText>
            </GuideSection>
            <GuideSection title="Linh văn">
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
                {runes.map((rune) => {
                  const config = SPIRIT_RUNE_CONFIG[rune];
                  return <Chip key={rune} variant="outlined" label={`${config.icon} ${config.label}: ${config.bonusDesc}`} sx={{ justifyContent: 'flex-start', height: 'auto', py: 0.75 }} />;
                })}
              </Box>
            </GuideSection>
            <GuideSection title="Phần thưởng khi vắng mặt">
              <GuideText>Chuồng và cấp chuồng tăng Vàng, thức ăn AFK; thời gian tích lũy có giới hạn. Không có mảnh thú.</GuideText>
            </GuideSection>
            <GuideSection title="Hồi sinh">
              <GuideText>Chỉ nội tại ghi rõ hồi sinh mới kích hoạt, tối đa 1 lần/trận. Niết Bàn hồi 50% HP; Nguyệt Cung hồi 35%.</GuideText>
            </GuideSection>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
