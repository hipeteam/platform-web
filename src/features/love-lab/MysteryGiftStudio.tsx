import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  Launch as LaunchIcon,
  QrCode2 as QrIcon,
} from '@mui/icons-material';
import { ShareExperienceModal } from './ShareExperienceModal';
import {
  LoveExperienceSummary,
  createLoveExperience,
} from '@/services/loveLabApi';
import { useLanguage } from '@/lib/language-context';

interface MysteryGiftStudioProps {
  experiences: LoveExperienceSummary[];
  onRefresh: () => void;
}

export function MysteryGiftStudio({ experiences, onRefresh }: MysteryGiftStudioProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [openModal, setOpenModal] = useState(false);
  const [title, setTitle] = useState(isVi ? 'Một Món Quà Bất Ngờ Dành Riêng Cho Em' : 'A Sweet Surprise Inside');
  const [recipientName, setRecipientName] = useState('');
  const [giftSecret, setGiftSecret] = useState(
    isVi ? 'Một chuyến du lịch cuối tuần cùng nhau & những cái ôm ấm áp! 🎟️✨' : 'A weekend trip together & infinite hugs! 🎟️✨'
  );
  const [shareTargetExp, setShareTargetExp] = useState<LoveExperienceSummary | null>(null);

  const handleCreate = async () => {
    if (!recipientName.trim()) return;
    await createLoveExperience({
      type: 'mystery_gift',
      title: title.trim(),
      recipient_name: recipientName.trim(),
      content_config: {
        envelope_message: isVi
          ? 'Mở chiếc hộp quà bí mật được chuẩn bị đặc biệt cho em...'
          : 'Open this secret gift box specially prepared for you...',
        revealed_gift: giftSecret,
      },
    });
    setOpenModal(false);
    onRefresh();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#f59e0b' }}>
            {t('🎁 Hộp Quà Bí Ẩn & Bất Ngờ Ngọt Ngào', '🎁 Mystery Gift & Surprise Box')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t(
              'Hộp quà tương tác với hiệu ứng mở hộp hoạt họa và lời nhắn bí mật bất ngờ.',
              'Interactive gift boxes with animated unboxing and multi-step envelope reveals.'
            )}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenModal(true)}
          sx={{
            background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
          }}
        >
          {t('Tạo Hộp Quà Mới', 'New Mystery Gift')}
        </Button>
      </Box>

      <Grid container spacing={2.5}>
        {experiences.map((exp) => (
          <Grid item xs={12} md={6} key={exp.id}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 3,
                background: isDark ? 'rgba(17, 27, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(16px)',
                border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.2)' : 'rgba(245, 158, 11, 0.35)'}`,
                boxShadow: isDark ? '0 10px 25px -5px rgba(0,0,0,0.4)' : '0 8px 20px -4px rgba(245, 158, 11, 0.1)',
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5, color: isDark ? '#ffffff' : theme.palette.text.primary }}>
                {exp.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                {t('Dành cho', 'For')} {exp.recipient_name} • {t('Lượt xem', 'Views')}: {exp.view_count}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<QrIcon />}
                  onClick={() => setShareTargetExp(exp)}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
                    color: '#fff',
                  }}
                >
                  {t('Chia sẻ & Mã QR', 'Share & QR')}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<LaunchIcon />}
                  component="a"
                  href={`/love-lab/view/${exp.slug}`}
                  target="_blank"
                  sx={{ textTransform: 'none', borderRadius: 2, borderColor: 'rgba(245, 158, 11, 0.4)', color: '#f59e0b' }}
                >
                  {t('Xem trước', 'Preview')}
                </Button>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Dialog
        open={openModal}
        onClose={() => setOpenModal(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            bgcolor: isDark ? 'rgba(15, 23, 42, 0.95)' : '#ffffff',
            backdropFilter: 'blur(20px)',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#f59e0b' }}>
          {t('Tạo Hộp Quà Bí Ẩn', 'Create Mystery Gift Box')}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <TextField
            label={t('Tiêu Đề Hộp Quà', 'Gift Title')}
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextField
            label={t('Tên Người Nhận', 'Recipient Name')}
            fullWidth
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
          <TextField
            label={t('Món Quà Bí Mật / Lời Hứa / Voucher', 'Secret Gift Message / Voucher / Promise')}
            multiline
            rows={3}
            fullWidth
            value={giftSecret}
            onChange={(e) => setGiftSecret(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOpenModal(false)}>{t('Hủy', 'Cancel')}</Button>
          <Button
            variant="contained"
            disabled={!recipientName.trim()}
            onClick={handleCreate}
            sx={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}
          >
            {t('Tạo Hộp Quà', 'Create Gift Box')}
          </Button>
        </DialogActions>
      </Dialog>
      <ShareExperienceModal
        open={Boolean(shareTargetExp)}
        onClose={() => setShareTargetExp(null)}
        experience={shareTargetExp}
      />
    </Box>
  );
}
