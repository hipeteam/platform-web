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
  IconButton,
  MenuItem,
  Paper,
  Snackbar,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  ContentCopy as CopyIcon,
  Favorite as HeartIcon,
} from '@mui/icons-material';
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('published');
  const [recipientPasscode, setRecipientPasscode] = useState('');
  const [question, setQuestion] = useState(isVi ? 'Em sẽ đồng ý làm người yêu anh chứ?' : 'Will you be my Valentine?');
  const [message, setMessage] = useState(
    isVi
      ? 'Từng giây từng phút bên em là những khoảnh khắc quý giá nhất trong cuộc đời anh...'
      : 'Every second spent with you is a memory I treasure forever...'
  );
  const [yesText, setYesText] = useState(isVi ? 'Em đồng ý! Ngàn lần đồng ý ❤️' : 'YES! A thousand times YES ❤️');
  const [noBehavior, setNoBehavior] = useState<'dodge' | 'shrink' | 'runaway'>('dodge');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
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
    setTitle('');
    setRecipientName('');
    setStatus('published');
    setRecipientPasscode('');
    setQuestion(isVi ? 'Em sẽ đồng ý làm người yêu anh chứ?' : 'Will you be my Valentine?');
    setMessage(
      isVi
        ? 'Từng giây từng phút bên em là những khoảnh khắc quý giá nhất trong cuộc đời anh...'
        : 'Every second spent with you is a memory I treasure forever...'
    );
    setYesText(isVi ? 'Em đồng ý! Ngàn lần đồng ý ❤️' : 'YES! A thousand times YES ❤️');
    setNoBehavior('dodge');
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
    setQuestion(detail.content_config.question || '');
    setMessage(detail.content_config.message || '');
    setYesText(detail.content_config.yes_text || '');
    setNoBehavior(detail.content_config.no_button_behavior || 'dodge');
    setFormError(null);
    setOpenModal(true);
  };

  const handleSave = async () => {
    if (!recipientName.trim()) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const content_config = {
        question,
        message,
        yes_text: yesText,
        no_button_behavior: noBehavior,
      };
      if (editingId) {
        await updateLoveExperience(editingId, {
          title: title.trim() || `Confession for ${recipientName.trim()}`,
          recipient_name: recipientName.trim(),
          status,
          ...(recipientPasscode.trim() ? { recipient_passcode: recipientPasscode.trim() } : {}),
          content_config,
        });
      } else {
        await createLoveExperience({
          type: 'confession',
          title: title.trim() || `Confession for ${recipientName.trim()}`,
          recipient_name: recipientName.trim(),
          ...(recipientPasscode.trim() ? { recipient_passcode: recipientPasscode.trim() } : {}),
          content_config,
        });
      }
      setOpenModal(false);
      onRefresh();
    } catch (err: unknown) {
      setFormError(
        getApiErrorMessage(err, t('Không thể lưu thư tỏ tình.', 'Could not save confession experience.'))
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyShareLink = (slug: string) => {
    const fullUrl = `${window.location.origin}/love-lab/view/${slug}`;
    navigator.clipboard?.writeText(fullUrl).catch(() => undefined);
    setCopiedSlug(slug);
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
          onClick={openCreateModal}
          sx={{
            background: 'linear-gradient(135deg, #e11d48, #ec4899)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {t('Tạo Thư Mới', 'New Confession')}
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
            border: `1px dashed ${isDark ? 'rgba(244, 114, 182, 0.25)' : 'rgba(244, 114, 182, 0.4)'}`,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {t('Chưa có thư tỏ tình nào. Hãy tạo thư đầu tiên!', 'No confession experiences yet. Create your first one!')}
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
                  border: `1px solid ${isDark ? 'rgba(244, 114, 182, 0.2)' : 'rgba(244, 114, 182, 0.35)'}`,
                  boxShadow: isDark ? '0 10px 25px -5px rgba(0,0,0,0.4)' : '0 8px 20px -4px rgba(244, 63, 94, 0.1)',
                  position: 'relative',
                  opacity: loadingDetailId === exp.id ? 0.7 : 1,
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                  <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                    <Chip
                      size="small"
                      label={exp.status === 'published' ? t('ĐÃ XUẤT BẢN', 'PUBLISHED') : exp.status === 'archived' ? t('LƯU TRỮ', 'ARCHIVED') : t('BẢN NHÁP', 'DRAFT')}
                      color={exp.status === 'published' ? 'success' : 'default'}
                      sx={{ fontSize: '0.75rem', fontWeight: 600 }}
                    />
                    {exp.has_passcode && (
                      <Chip
                        size="small"
                        label={t('Có mật mã', 'Passcode')}
                        variant="outlined"
                        color="warning"
                        sx={{ fontSize: '0.7rem' }}
                      />
                    )}
                  </Box>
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
                  <Typography variant="caption" sx={{ flexGrow: 1, minWidth: 0, color: '#f472b6', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    /love-lab/view/{exp.slug}
                  </Typography>
                  <IconButton
                    size="small"
                    aria-label={t('Sao chép liên kết', 'Copy link')}
                    onClick={() => copyShareLink(exp.slug)}
                    sx={{ color: '#f472b6' }}
                  >
                    <CopyIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>

                <LoveExperienceCardActions
                  experience={exp}
                  accentGradient="linear-gradient(135deg, #f43f5e, #ec4899)"
                  accentColor="#f472b6"
                  borderColor="rgba(244, 114, 182, 0.4)"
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
        <DialogTitle sx={{ fontWeight: 700, color: '#f43f5e' }}>
          {editingId
            ? t('Chỉnh Sửa Thư Tỏ Tình', 'Edit Proposal / Confession')
            : t('Tạo Lời Cầu Hôn / Tỏ Tình', 'Create Proposal / Confession')}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          {formError && <Alert severity="error">{formError}</Alert>}
          <TextField
            label={t('Tên Người Nhận', 'Recipient Name')}
            placeholder={t('Công Chúa Nhỏ / Em Bé', 'e.g. My Princess / Sweetheart')}
            fullWidth
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
          {editingId && (
            <>
              <TextField
                label={t('Tiêu Đề', 'Title')}
                fullWidth
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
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
            </>
          )}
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
          <TextField
            label={t('Mật Mã Bảo Vệ (tùy chọn)', 'Recipient Passcode (optional)')}
            type="password"
            fullWidth
            value={recipientPasscode}
            onChange={(e) => setRecipientPasscode(e.target.value)}
            helperText={
              editingId
                ? t('Để trống nếu giữ nguyên mật mã hiện tại.', 'Leave blank to keep existing passcode.')
                : t('Người nhận cần nhập mật mã này để xem.', 'Recipient will enter this passcode to unlock.')
            }
          />
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
              {t('Phản ứng khi rê chuột hoặc bấm vào nút "TỪ CHỐI":', 'Behavior when hovering or tapping NO:')}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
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
          <Button onClick={() => setOpenModal(false)} disabled={submitting}>
            {t('Hủy', 'Cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={!recipientName.trim() || submitting}
            onClick={() => void handleSave()}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
            sx={{ background: 'linear-gradient(135deg, #e11d48, #ec4899)' }}
          >
            {editingId
              ? t('Lưu Thay Đổi', 'Save Changes')
              : t('Tạo & Tạo Liên Kết', 'Create & Generate Link')}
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

      <Snackbar
        open={Boolean(copiedSlug)}
        autoHideDuration={3000}
        onClose={() => setCopiedSlug(null)}
        message={t('Đã sao chép liên kết bí mật vào bộ nhớ tạm!', 'Secret link copied to clipboard!')}
      />
    </Box>
  );
}
