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

interface StoryStudioProps {
  experiences: LoveExperienceSummary[];
  onRefresh: () => void;
}

export function StoryStudio({ experiences, onRefresh }: StoryStudioProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [openModal, setOpenModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState(isVi ? 'Hành Trình Tình Yêu Của Chúng Mình' : 'Our Journey of Love');
  const [recipientName, setRecipientName] = useState('');
  const [relationshipDate, setRelationshipDate] = useState('2024-02-14');
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('published');
  const [recipientPasscode, setRecipientPasscode] = useState('');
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
    setTitle(isVi ? 'Hành Trình Tình Yêu Của Chúng Mình' : 'Our Journey of Love');
    setRecipientName('');
    setRelationshipDate('2024-02-14');
    setStatus('published');
    setRecipientPasscode('');
    setFormError(null);
    setOpenModal(true);
  };

  const handleOpenEdit = async (exp: LoveExperienceSummary) => {
    const detail = await loadForEdit(exp);
    if (!detail) return;
    setEditingId(detail.id);
    setTitle(detail.title);
    setRecipientName(detail.recipient_name);
    setRelationshipDate(detail.content_config.anniversary_date || '2024-02-14');
    setStatus(detail.status);
    setRecipientPasscode('');
    setFormError(null);
    setOpenModal(true);
  };

  const handleSave = async () => {
    if (!recipientName.trim()) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const content_config = {
        anniversary_date: relationshipDate,
        sections: [
          {
            id: 'sec-1',
            type: 'hero',
            title: title.trim(),
            content: `A website dedicated to every smile and promise shared with ${recipientName.trim()}.`,
          },
          {
            id: 'sec-2',
            type: 'counter',
            title: isVi ? 'Những Ngày Bên Nhau' : 'Days of Loving You',
            content: isVi ? 'Đếm từng nhịp đập yêu thương cùng em.' : 'Counting every single heartbeat together.',
          },
          {
            id: 'sec-3',
            type: 'love_letter',
            title: isVi ? 'Gửi Người Duy Nhất Của Anh' : 'To My One and Only',
            content: isVi
              ? 'Từ ngày đầu tiên ta gặp nhau, thế giới của anh trở nên rạng rỡ và ấm áp hơn bao giờ hết...'
              : 'From the first day we met, my world became infinitely brighter and warmer...',
          },
        ],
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
          type: 'love_page',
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
        getApiErrorMessage(err, t('Không thể lưu trang kỷ niệm.', 'Could not save story page.'))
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
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#ec4899' }}>
            {t('📖 Trang Kỷ Niệm & Câu Chuyện Tình Yêu', '📖 Love Page & Memory Story Studio')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t(
              'Thiết kế trang kỷ niệm với đồng hồ đếm ngày yêu, cột mốc hình ảnh và bức thư tình ngọt ngào.',
              'Build multi-section romance pages: Relationship counters, photo milestones & letters.'
            )}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openCreateModal}
          sx={{
            background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {t('Tạo Trang Kỷ Niệm', 'New Love Page')}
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
            border: `1px dashed ${isDark ? 'rgba(236, 72, 153, 0.25)' : 'rgba(236, 72, 153, 0.4)'}`,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {t('Chưa có trang kỷ niệm nào.', 'No love pages created yet.')}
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
                  border: `1px solid ${isDark ? 'rgba(236, 72, 153, 0.2)' : 'rgba(236, 72, 153, 0.35)'}`,
                  boxShadow: isDark ? '0 10px 25px -5px rgba(0,0,0,0.4)' : '0 8px 20px -4px rgba(236, 72, 153, 0.1)',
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
                  accentGradient="linear-gradient(135deg, #ec4899, #8b5cf6)"
                  accentColor="#ec4899"
                  borderColor="rgba(236, 72, 153, 0.4)"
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
        <DialogTitle sx={{ fontWeight: 700, color: '#ec4899' }}>
          {editingId
            ? t('Chỉnh Sửa Trang Kỷ Niệm', 'Edit Love Story Page')
            : t('Tạo Trang Kỷ Niệm Tình Yêu', 'Create Love Story Page')}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          {formError && <Alert severity="error">{formError}</Alert>}
          <TextField
            label={t('Tiêu Đề Trang', 'Page Title')}
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextField
            label={t('Tên Người Ấy', "Beloved's Name")}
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
            label={t('Ngày Kỷ Niệm Bắt Đầu Yêu', 'Relationship Anniversary Date')}
            type="date"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={relationshipDate}
            onChange={(e) => setRelationshipDate(e.target.value)}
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
            sx={{ background: 'linear-gradient(135deg, #ec4899, #8b5cf6)' }}
          >
            {editingId
              ? t('Lưu Thay Đổi', 'Save Changes')
              : t('Xuất Bản Trang Kỷ Niệm', 'Publish Story Page')}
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
