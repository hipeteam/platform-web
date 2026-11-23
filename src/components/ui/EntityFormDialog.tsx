import { useState, type FormEvent, type ReactNode } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import { ConfirmDialog } from './ConfirmDialog';

export interface EntityFormDialogProps {
  open: boolean;
  title: string;
  submitLabel?: string;
  cancelLabel?: string;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg';
  loading?: boolean;
  dirty?: boolean;
  errorMessage?: string | null;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onClose: () => void;
  children: ReactNode;
}

export function EntityFormDialog({
  open,
  title,
  submitLabel,
  cancelLabel,
  maxWidth = 'sm',
  loading = false,
  dirty = false,
  errorMessage,
  onSubmit,
  onClose,
  children,
}: EntityFormDialogProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { tr } = useLanguage();
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const resolvedSubmit = submitLabel ?? tr('common.save');
  const resolvedCancel = cancelLabel ?? tr('common.cancel');

  const handleRequestClose = () => {
    if (loading) return;
    if (dirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onClose();
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={handleRequestClose}
        maxWidth={maxWidth}
        fullWidth
        fullScreen={isMobile}
      >
        <form onSubmit={onSubmit} noValidate>
          <DialogTitle
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              pr: 1.5,
            }}
          >
            <span>{title}</span>
            <IconButton
              size="small"
              onClick={handleRequestClose}
              disabled={loading}
              aria-label={tr('common.closeDialog')}
              sx={{ color: 'text.secondary', flexShrink: 0 }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers>
            {errorMessage && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorMessage}
              </Alert>
            )}
            {children}
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
            <Button onClick={handleRequestClose} disabled={loading} color="inherit">
              {resolvedCancel}
            </Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? tr('common.saving') : resolvedSubmit}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title={tr('ui.discardTitle')}
        description={tr('ui.discardDescription')}
        confirmLabel={tr('ui.discardConfirm')}
        cancelLabel={tr('ui.discardCancel')}
        destructive
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          onClose();
        }}
        onClose={() => setConfirmDiscardOpen(false)}
      />
    </>
  );
}
