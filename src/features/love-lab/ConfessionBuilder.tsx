import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  IconButton,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  useTheme,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Favorite as HeartIcon,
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

interface ConfessionBuilderProps {
  experiences: LoveExperienceSummary[];
  onRefresh: () => void;
}

export function ConfessionBuilder({ experiences, onRefresh }: ConfessionBuilderProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [openModal, setOpenModal] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [question, setQuestion] = useState(isVi ? 'Em sẽ đồng ý làm người yêu anh chứ?' : 'Will you be my Valentine?');
  const [message, setMessage] = useState(
    isVi
      ? 'Từng giây từng phút bên em là những khoảnh khắc quý giá nhất trong cuộc đời anh...'
      : 'Every second spent with you is a memory I treasure forever...'
  );
  const [yesText, setYesText] = useState(isVi ? 'Em đồng ý! Ngàn lần đồng ý ❤️' : 'YES! A thousand times YES ❤️');
  const [noBehavior, setNoBehavior] = useState<'dodge' | 'shrink' | 'runaway'>('dodge');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [shareTargetExp, setShareTargetExp] = useState<LoveExperienceSummary | null>(null);

  const handleCreate = async () => {
    if (!recipientName.trim()) return;
    await createLoveExperience({
      type: 'confession',
      title: `Confession for ${recipientName}`,
      recipient_name: recipientName.trim(),
      content_config: {
        question,
        message,
        yes_text: yesText,
        no_button_behavior: noBehavior,
      },
    });
    setOpenModal(false);
    setRecipientName('');
    onRefresh();
  };

  const copyShareLink = (slug: string) => {
    const fullUrl = `${window.location.origin}/love-lab/view/${slug}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(slug);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#f43f5e' }}>
            {t('💌 Thư Tỏ Tình & Lời Cầu Hôn Ngọt Ngào', '💌 Love Confession & Proposal Builder')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t(
              'Tạo liên kết tỏ tình tương tác với nút KHÔNG biết né tránh cực đáng yêu và pháo hoa rực rỡ.',
              'Create an interactive confession link with runaway NO button and celebration fireworks.'
            )}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenModal(true)}
          sx={{
            background: 'linear-gradient(135deg, #e11d48, #ec4899)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
          }}
        >
          {t('Tạo Thư Mới', 'New Confession')}
        </Button>
      </Box>

      {/* Grid of experiences */}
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
                border: `1px solid ${isDark ? 'rgba(244, 114, 182, 0.2)' : 'rgba(244, 114, 182, 0.35)'}`,
                boxShadow: isDark ? '0 10px 25px -5px rgba(0,0,0,0.4)' : '0 8px 20px -4px rgba(244, 63, 94, 0.1)',
                position: 'relative',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Chip
                  size="small"
                  label={exp.status === 'published' ? t('ĐÃ XUẤT BẢN', 'PUBLISHED') : t('BẢN NHÁP', 'DRAFT')}
                  color={exp.status === 'published' ? 'success' : 'default'}
                  sx={{ fontSize: '0.75rem', fontWeight: 600 }}
                />
                {exp.accepted_at && (
                  <Chip
                    size="small"
                    icon={<HeartIcon sx={{ fontSize: 14 }} />}
                    label={t('Đã Đồng Ý! ❤️', 'Said YES! ❤️')}
                    sx={{ bgcolor: 'rgba(236, 72, 153, 0.2)', color: '#ec4899', fontWeight: 600 }}
                  />
                )}
              </Box>

              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5, color: isDark ? '#ffffff' : theme.palette.text.primary }}>
                {t('Gửi tới', 'To')}: {exp.recipient_name}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                {t('Lượt xem', 'Views')}: {exp.view_count} • {t('Khởi tạo', 'Created')}: {new Date(exp.created_at).toLocaleDateString(isVi ? 'vi-VN' : 'en-US')}
              </Typography>

              {/* Share link snippet */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 1.2,
                  bgcolor: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(244, 114, 182, 0.08)',
                  borderRadius: 2,
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(244, 114, 182, 0.25)'}`,
                  mb: 2,
                }}
              >
                <Typography variant="caption" sx={{ flexGrow: 1, color: '#f472b6', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  /love-lab/view/{exp.slug}
                </Typography>
                <IconButton size="small" onClick={() => copyShareLink(exp.slug)} sx={{ color: '#f472b6' }}>
                  <CopyIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<QrIcon />}
                  onClick={() => setShareTargetExp(exp)}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #f43f5e, #ec4899)',
                    '&:hover': { background: 'linear-gradient(135deg, #e11d48, #db2777)' },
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
                  sx={{ textTransform: 'none', borderRadius: 2, borderColor: 'rgba(244, 114, 182, 0.4)', color: '#f472b6' }}
                >
                  {t('Xem trước', 'Preview')}
                </Button>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Creation Modal */}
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
        <DialogTitle sx={{ fontWeight: 700, color: '#f43f5e' }}>
          {t('Tạo Lời Cầu Hôn / Tỏ Tình', 'Create Proposal / Confession')}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <TextField
            label={t('Tên Người Nhận', 'Recipient Name')}
            placeholder={t('Ví dụ: Công Chúa Nhỏ / Em Bé', 'e.g. My Princess / Sweetheart')}
            fullWidth
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
          <TextField
            label={t('Câu Hỏi Tỏ Tình', 'Proposal Question')}
            fullWidth
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <TextField
            label={t('Lời Nhắn Nhủ Yêu Thương', 'Tender Message')}
            multiline
            rows={3}
            fullWidth
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <TextField
            label={t('Thông Điệp Khi Bấm "Đồng Ý"', 'Button YES Message')}
            fullWidth
            value={yesText}
            onChange={(e) => setYesText(e.target.value)}
          />
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
              {t('Phản ứng khi rê chuột hoặc bấm vào nút "TỪ CHỐI":', 'Behavior when hovering or tapping NO:')}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {(['dodge', 'runaway', 'shrink'] as const).map((mode) => (
                <Chip
                  key={mode}
                  label={
                    mode === 'dodge'
                      ? t('NÉ TRÁNH', 'DODGE')
                      : mode === 'runaway'
                      ? t('CHẠY TRỐN', 'RUNAWAY')
                      : t('THU NHỎ', 'SHRINK')
                  }
                  clickable
                  color={noBehavior === mode ? 'primary' : 'default'}
                  onClick={() => setNoBehavior(mode)}
                />
              ))}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOpenModal(false)}>{t('Hủy', 'Cancel')}</Button>
          <Button
            variant="contained"
            disabled={!recipientName.trim()}
            onClick={handleCreate}
            sx={{ background: 'linear-gradient(135deg, #e11d48, #ec4899)' }}
          >
            {t('Tạo & Tạo Liên Kết', 'Create & Generate Link')}
          </Button>
        </DialogActions>
      </Dialog>

      <ShareExperienceModal
        open={Boolean(shareTargetExp)}
        onClose={() => setShareTargetExp(null)}
        experience={shareTargetExp}
      />

      <Snackbar
        open={Boolean(copiedSlug)}
        autoHideDuration={3000}
        onClose={() => setCopiedSlug(null)}
        message={t('Đã sao chép liên kết bí mật vào bộ nhớ tạm!', 'Secret link copied to clipboard!')}
      />
    </Box>
  );
}
