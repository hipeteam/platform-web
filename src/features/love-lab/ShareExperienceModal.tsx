import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  IconButton,
  TextField,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  Close as CloseIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
  QrCode2 as QrIcon,
  Launch as LaunchIcon,
  Favorite as HeartIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { LoveExperienceSummary } from '@/services/loveLabApi';
import { useLanguage } from '@/lib/language-context';

interface ShareExperienceModalProps {
  open: boolean;
  onClose: () => void;
  experience: LoveExperienceSummary | null;
}

export const ShareExperienceModal: React.FC<ShareExperienceModalProps> = ({
  open,
  onClose,
  experience,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  if (!experience) return null;

  const fullUrl = `${window.location.origin}/love-lab/view/${experience.slug}`;
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=8&data=${encodeURIComponent(fullUrl)}`;

  const romanticMessage = isVi
    ? `Gửi ${experience.recipient_name} thân yêu,\nMình đã chuẩn bị một bất ngờ lãng mạn dành riêng cho bạn. Hãy mở món quà bí mật này nhé:\n${fullUrl} ❤️✨`
    : `Dearest ${experience.recipient_name},\nI prepared a special romantic surprise just for you. Open your secret gift here:\n${fullUrl} ❤️✨`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(romanticMessage);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 2500);
  };

  const handleDownloadQr = async () => {
    try {
      const res = await fetch(qrApiUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `love-qr-${experience.recipient_name.toLowerCase().replace(/\s+/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(qrApiUrl, '_blank');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          bgcolor: isDark ? 'rgba(19, 29, 46, 0.95)' : 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(24px)',
          border: '1px solid rgba(244, 63, 94, 0.25)',
          boxShadow: '0 20px 50px -10px rgba(244, 63, 94, 0.3)',
          p: { xs: 1, sm: 2 },
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Box
            sx={{
              p: 0.8,
              borderRadius: '10px',
              bgcolor: 'rgba(244, 63, 94, 0.15)',
              color: '#f43f5e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <QrIcon sx={{ fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              {t('Chia sẻ món quà tình yêu', 'Share Romance Experience')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {t('Gửi tặng:', 'To:')} <strong style={{ color: '#f43f5e' }}>{experience.recipient_name}</strong>
              <HeartIcon sx={{ fontSize: 12, color: '#f43f5e' }} />
            </Typography>
          </Box>
        </Box>
        <IconButton size="small" onClick={onClose} sx={{ color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {/* QR Code Presentation Box */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2.5,
            borderRadius: '20px',
            background: isDark
              ? 'linear-gradient(135deg, rgba(244, 63, 94, 0.1), rgba(236, 72, 153, 0.05))'
              : 'linear-gradient(135deg, rgba(255, 241, 242, 0.8), rgba(253, 242, 248, 0.8))',
            border: '1px solid rgba(244, 114, 182, 0.25)',
          }}
        >
          <Box
            sx={{
              p: 1.5,
              bgcolor: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
              lineHeight: 0,
            }}
          >
            <Box
              component="img"
              src={qrApiUrl}
              alt="Love Lab QR Code"
              sx={{
                width: { xs: 160, sm: 190 },
                height: { xs: 160, sm: 190 },
                borderRadius: '8px',
                display: 'block',
              }}
            />
          </Box>
          <Typography variant="caption" sx={{ mt: 1.5, color: 'text.secondary', fontWeight: 600 }}>
            {t('Quét mã QR bằng Camera điện thoại để mở thiệp ngay lập tức 📲', 'Scan this QR code with any mobile camera to view instantly 📲')}
          </Typography>
          <Button
            size="small"
            startIcon={<DownloadIcon />}
            onClick={handleDownloadQr}
            sx={{
              mt: 1,
              borderRadius: '10px',
              textTransform: 'none',
              fontSize: '0.78rem',
              color: '#f43f5e',
            }}
          >
            {t('Tải ảnh mã QR', 'Download QR Image')}
          </Button>
        </Box>

        {/* 1-Click Copy Link Box */}
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.8 }}>
            {t('Liên kết trực tiếp:', 'Direct Link:')}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              size="small"
              fullWidth
              value={fullUrl}
              InputProps={{
                readOnly: true,
                sx: {
                  borderRadius: '12px',
                  fontFamily: 'monospace',
                  fontSize: '0.85rem',
                  bgcolor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.03)',
                },
              }}
            />
            <Button
              variant="contained"
              onClick={handleCopyLink}
              startIcon={copiedLink ? <CheckIcon /> : <CopyIcon />}
              sx={{
                borderRadius: '12px',
                textTransform: 'none',
                fontWeight: 700,
                minWidth: 120,
                background: copiedLink ? '#10b981' : 'linear-gradient(135deg, #f43f5e, #ec4899)',
                '&:hover': {
                  background: copiedLink ? '#059669' : 'linear-gradient(135deg, #e11d48, #db2777)',
                },
              }}
            >
              {copiedLink ? t('Đã chép!', 'Copied!') : t('Sao chép', 'Copy Link')}
            </Button>
          </Box>
        </Box>

        {/* Romantic Message Template */}
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.8 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {t('Lời nhắn gửi kèm mẫu:', 'Romantic Message Template:')}
            </Typography>
            <Tooltip title={isVi ? 'Sao chép toàn bộ lời nhắn' : 'Copy entire message'}>
              <Button
                size="small"
                onClick={handleCopyMessage}
                startIcon={copiedMessage ? <CheckIcon /> : <CopyIcon />}
                sx={{ textTransform: 'none', fontSize: '0.75rem', color: copiedMessage ? '#10b981' : '#f43f5e' }}
              >
                {copiedMessage ? t('Đã sao chép lời nhắn!', 'Message Copied!') : t('Sao chép lời nhắn', 'Copy Message')}
              </Button>
            </Tooltip>
          </Box>
          <TextField
            multiline
            rows={3}
            fullWidth
            value={romanticMessage}
            InputProps={{
              readOnly: true,
              sx: {
                borderRadius: '12px',
                fontSize: '0.82rem',
                bgcolor: isDark ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.02)',
              },
            }}
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 1, justifyContent: 'space-between' }}>
        <Button
          startIcon={<LaunchIcon />}
          component="a"
          href={fullUrl}
          target="_blank"
          sx={{ borderRadius: '10px', textTransform: 'none', color: theme.palette.text.secondary }}
        >
          {t('Mở xem trước', 'Open Preview')}
        </Button>
        <Button
          variant="outlined"
          onClick={onClose}
          sx={{ borderRadius: '10px', textTransform: 'none', borderColor: 'rgba(244, 63, 94, 0.4)', color: '#f43f5e' }}
        >
          {t('Đóng', 'Close')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
