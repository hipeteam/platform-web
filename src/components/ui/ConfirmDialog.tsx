import { useState } from 'react';
import { Button, DialogContentText, TextField } from '@mui/material';
import { useLanguage } from '@/lib/language-context';
import { ResponsiveDialog } from './ResponsiveDialog';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Khi truyền giá trị, user phải nhập đúng chuỗi này mới bấm xác nhận được */
  requireConfirmText?: string;
  loading?: boolean;
  disablePortal?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  requireConfirmText,
  loading = false,
  disablePortal = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { tr } = useLanguage();
  const [typedText, setTypedText] = useState('');

  const resolvedConfirm = confirmLabel ?? tr('common.confirm');
  const resolvedCancel = cancelLabel ?? tr('common.cancel');
  const matchesRequired = !requireConfirmText || typedText.trim() === requireConfirmText;

  const handleClose = () => {
    if (loading) return;
    setTypedText('');
    onClose();
  };

  const handleConfirm = async () => {
    if (!matchesRequired || loading) return;
    await onConfirm();
    setTypedText('');
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={handleClose}
      title={title}
      maxWidth="xs"
      disableClose={loading}
      disableFullScreenOnMobile
      disablePortal={disablePortal}
      actions={
        <>
          <Button onClick={handleClose} disabled={loading} color="inherit">
            {resolvedCancel}
          </Button>
          <Button
            onClick={handleConfirm}
            variant="contained"
            color={destructive ? 'error' : 'primary'}
            disabled={!matchesRequired || loading}
          >
            {loading ? tr('common.processing') : resolvedConfirm}
          </Button>
        </>
      }
    >
      <DialogContentText sx={{ mb: requireConfirmText ? 2 : 0 }}>
        {description}
      </DialogContentText>
      {requireConfirmText && (
        <TextField
          autoFocus
          fullWidth
          size="small"
          label={tr('ui.typeToConfirm', { text: requireConfirmText })}
          value={typedText}
          onChange={(e) => setTypedText(e.target.value)}
          disabled={loading}
        />
      )}
    </ResponsiveDialog>
  );
}
