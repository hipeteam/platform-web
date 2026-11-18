import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Paper,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { ShareExperienceModal } from './ShareExperienceModal';
import {
  DeleteExperienceConfirmDialog,
  LoveExperienceCardActions,
} from './LoveExperienceCardActions';
import { useLoveExperienceActions } from './useLoveExperienceActions';
import {
  createLoveExperience,
  updateLoveExperience,
  type LoveExperienceSummary,
} from '@/services/loveLabApi';
import { getApiErrorMessage } from '@/services/api';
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState(isVi ? 'Một Món Quà Bất Ngờ Dành Riêng Cho Em' : 'A Sweet Surprise Inside');
  const [recipientName, setRecipientName] = useState('');
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('published');
  const [recipientPasscode, setRecipientPasscode] = useState('');
  const [giftSecret, setGiftSecret] = useState(
    isVi ? 'Một chuyến du lịch cuối tuần cùng nhau & những cái ôm ấm áp! 🎟️✨' : 'A weekend trip together & infinite hugs! 🎟️✨'
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [shareTargetExp, setShareTargetExp] = useState<LoveExperienceSummary | null>(null);

  const {
    deleteTarget,
    setDeleteTarget,
    deleting,
    deleteError,
    actionError,
    loadingDetailId,
    loadForEdit,
    confirmDelete,
  } = useLoveExperienceActions(onRefresh);

  const openCreateModal = () => {
    setEditingId(null);
    setTitle(isVi ? 'Một Món Quà Bất Ngờ Dành Riêng Cho Em' : 'A Sweet Surprise Inside');
    setRecipientName('');
    setStatus('published');
    setRecipientPasscode('');
    setGiftSecret(
      isVi ? 'Một chuyến du lịch cuối tuần cùng nhau & những cái ôm ấm áp! 🎟️✨' : 'A weekend trip together & infinite hugs! 🎟️✨'
    );
    setFormError(null);
    setOpenModal(true);
  };

  const handleOpenEdit = async (exp: LoveExperienceSummary) => {
    const detail = await loadForEdit(exp);
    if (!detail) return;
    setEditingId(detail.id);
    setTitle(detail.title);
    setRecipientName(detail.recipient_name);
    setStatus(detail.status);
    setRecipientPasscode('');
    setGiftSecret(detail.content_config.revealed_gift || '');
    setFormError(null);
    setOpenModal(true);
  };

  const handleSave = async () => {
    if (!recipientName.trim()) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const content_config = {
        envelope_message: isVi
          ? 'Mở chiếc hộp quà bí mật được chuẩn bị đặc biệt cho em...'
          : 'Open this secret gift box specially prepared for you...',
        revealed_gift: giftSecret,
      };
      if (editingId) {
        await updateLoveExperience(editingId, {
          title: title.trim(),
          recipient_name: recipientName.trim(),
          status,
          ...(recipientPasscode.trim() ? { recipient_passcode: recipientPasscode.trim() } : {}),
          content_config,
        });
      } else {
        await createLoveExperience({
          type: 'mystery_gift',
          title: title.trim(),
          recipient_name: recipientName.trim(),
          ...(recipientPasscode.trim() ? { recipient_passcode: recipientPasscode.trim() } : {}),
          content_config,
        });
      }
      setOpenModal(false);
      onRefresh();
    } catch (err: unknown) {
      setFormError(
        getApiErrorMessage(err, t('Không thể lưu hộp quà.', 'Could not save mystery gift.'))
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 3,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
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
          onClick={openCreateModal}
          sx={{
            background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {t('Tạo Hộp Quà Mới', 'New Mystery Gift')}
        </Button>
      </Box>

      {actionError && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          {actionError}
        </Alert>
      )}

      {experiences.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: 3,
            textAlign: 'center',
            border: `1px dashed ${isDark ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.4)'}`,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {t('Chưa có hộp quà nào.', 'No mystery gifts created yet.')}
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2.5}>
          {experiences.map((exp) => (
            <Grid item xs={12} md={6} key={exp.id}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 2.25, sm: 3 },
                  borderRadius: 3,
                  background: isDark ? 'rgba(17, 27, 46, 0.75)' : 'rgba(255, 255, 255, 0.9)',
                  backdropFilter: 'blur(16px)',
                  border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.2)' : 'rgba(245, 158, 11, 0.35)'}`,
                  boxShadow: isDark ? '0 10px 25px -5px rgba(0,0,0,0.4)' : '0 8px 20px -4px rgba(245, 158, 11, 0.1)',
                  opacity: loadingDetailId === exp.id ? 0.7 : 1,
                }}
              >
                <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1 }}>
                  <Chip
                    size="small"
                    label={exp.status.toUpperCase()}
                    color={exp.status === 'published' ? 'success' : 'default'}
                    sx={{ fontSize: '0.7rem', fontWeight: 600 }}
                  />
                  {exp.has_passcode && (
                    <Chip size="small" label={t('Có mật mã', 'Passcode')} variant="outlined" color="warning" sx={{ fontSize: '0.7rem' }} />
                  )}
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5, color: isDark ? '#ffffff' : theme.palette.text.primary }}>
                  {exp.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                  {t('Dành cho', 'For')} {exp.recipient_name} • {t('Lượt xem', 'Views')}: {exp.view_count}
                </Typography>
                <LoveExperienceCardActions
                  experience={exp}
                  accentGradient="linear-gradient(135deg, #f59e0b, #ef4444)"
                  accentColor="#f59e0b"
                  borderColor="rgba(245, 158, 11, 0.4)"
                  onShare={setShareTargetExp}
                  onEdit={(target) => void handleOpenEdit(target)}
                  onDelete={setDeleteTarget}
                />
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog
        open={openModal}
        onClose={submitting ? undefined : () => setOpenModal(false)}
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
          {editingId
            ? t('Chỉnh Sửa Hộp Quà Bí Ẩn', 'Edit Mystery Gift Box')
            : t('Tạo Hộp Quà Bí Ẩn', 'Create Mystery Gift Box')}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          {formError && <Alert severity="error">{formError}</Alert>}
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
          {editingId && (
            <TextField
              select
              label={t('Trạng Thái', 'Status')}
              fullWidth
              value={status}
              onChange={(e) => setStatus(e.target.value as 'draft' | 'published' | 'archived')}
            >
              <MenuItem value="published">{t('Đã xuất bản', 'Published')}</MenuItem>
              <MenuItem value="draft">{t('Bản nháp', 'Draft')}</MenuItem>
              <MenuItem value="archived">{t('Lưu trữ', 'Archived')}</MenuItem>
            </TextField>
          )}
          <TextField
            label={t('Món Quà Bí Mật / Lời Hứa / Voucher', 'Secret Gift Message / Voucher / Promise')}
            multiline
            rows={3}
            fullWidth
            value={giftSecret}
            onChange={(e) => setGiftSecret(e.target.value)}
          />
          <TextField
            label={t('Mật Mã Bảo Vệ (tùy chọn)', 'Recipient Passcode (optional)')}
            type="password"
            fullWidth
            value={recipientPasscode}
            onChange={(e) => setRecipientPasscode(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOpenModal(false)} disabled={submitting}>
            {t('Hủy', 'Cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={!recipientName.trim() || submitting}
            onClick={() => void handleSave()}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
            sx={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}
          >
            {editingId
              ? t('Lưu Thay Đổi', 'Save Changes')
              : t('Tạo Hộp Quà', 'Create Gift Box')}
          </Button>
        </DialogActions>
      </Dialog>

      <DeleteExperienceConfirmDialog
        experience={deleteTarget}
        deleting={deleting}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />

      <ShareExperienceModal
        open={Boolean(shareTargetExp)}
        onClose={() => setShareTargetExp(null)}
        experience={shareTargetExp}
      />
    </Box>
  );
}
