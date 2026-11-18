import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  DeleteOutline as DeleteIcon,
  EditOutlined as EditIcon,
  Launch as LaunchIcon,
  QrCode2 as QrIcon,
} from '@mui/icons-material';
import type { LoveExperienceSummary } from '@/services/loveLabApi';
import { useLanguage } from '@/lib/language-context';

interface LoveExperienceCardActionsProps {
  experience: LoveExperienceSummary;
  accentGradient: string;
  accentColor: string;
  borderColor: string;
  onShare: (experience: LoveExperienceSummary) => void;
  onEdit: (experience: LoveExperienceSummary) => void;
  onDelete: (experience: LoveExperienceSummary) => void;
}

export function LoveExperienceCardActions({
  experience,
  accentGradient,
  accentColor,
  borderColor,
  onShare,
  onEdit,
  onDelete,
}: LoveExperienceCardActionsProps) {
  const { t } = useLanguage();

  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
      <Button
        size="small"
        variant="contained"
        startIcon={<QrIcon />}
        onClick={() => onShare(experience)}
        sx={{
          textTransform: 'none',
          borderRadius: 2,
          fontWeight: 700,
          background: accentGradient,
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
        href={`/love-lab/view/${experience.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        sx={{
          textTransform: 'none',
          borderRadius: 2,
          borderColor,
          color: accentColor,
        }}
      >
        {t('Xem trước', 'Preview')}
      </Button>
      <Tooltip title={t('Chỉnh sửa', 'Edit')}>
        <IconButton
          size="small"
          aria-label={`${t('Chỉnh sửa', 'Edit')} ${experience.title || experience.recipient_name}`}
          onClick={() => onEdit(experience)}
          sx={{
            border: `1px solid ${borderColor}`,
            borderRadius: 2,
            color: accentColor,
          }}
        >
          <EditIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={t('Xóa trải nghiệm', 'Delete experience')}>
        <IconButton
          size="small"
          aria-label={`${t('Xóa', 'Delete')} ${experience.title || experience.recipient_name}`}
          onClick={() => onDelete(experience)}
          color="error"
          sx={{
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: 2,
          }}
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

interface DeleteExperienceConfirmDialogProps {
  experience: LoveExperienceSummary | null;
  deleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteExperienceConfirmDialog({
  experience,
  deleting,
  error,
  onClose,
  onConfirm,
}: DeleteExperienceConfirmDialogProps) {
  const { t } = useLanguage();

  return (
    <Dialog open={Boolean(experience)} onClose={deleting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        {t('Xác nhận xóa trải nghiệm', 'Delete Experience')}
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Typography variant="body2" color="text.secondary">
          {t(
            `Bạn có chắc chắn muốn xóa trải nghiệm dành cho "${experience?.recipient_name || ''}"? Liên kết chia sẻ sẽ không thể truy cập nữa.`,
            `Are you sure you want to delete "${experience?.title || experience?.recipient_name || ''}"? Its share link will stop working.`
          )}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={deleting}>
          {t('Hủy', 'Cancel')}
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={onConfirm}
          disabled={deleting}
          startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : <DeleteIcon />}
        >
          {deleting ? t('Đang xóa...', 'Deleting...') : t('Xóa', 'Delete')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
