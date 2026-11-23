import { Close as CloseIcon } from '@mui/icons-material';
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  useMediaQuery,
  useTheme,
  type Breakpoint,
  type DialogProps,
} from '@mui/material';
import type { ReactNode } from 'react';
import { useLanguage } from '@/lib/language-context';

export interface ResponsiveDialogProps
  extends Omit<DialogProps, 'title' | 'onClose'> {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  maxWidth?: Breakpoint | false;
  dividers?: boolean;
  showCloseButton?: boolean;
  closeLabel?: string;
  disableClose?: boolean;
  disableFullScreenOnMobile?: boolean;
}

export function ResponsiveDialog({
  open,
  onClose,
  title,
  children,
  actions,
  maxWidth = 'sm',
  fullWidth = true,
  dividers = false,
  showCloseButton = true,
  closeLabel,
  disableClose = false,
  disableFullScreenOnMobile = false,
  ...dialogProps
}: ResponsiveDialogProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { tr } = useLanguage();
  const resolvedCloseLabel = closeLabel ?? tr('common.closeDialog');

  const handleClose = () => {
    if (disableClose) return;
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth={maxWidth}
      fullWidth={fullWidth}
      fullScreen={!disableFullScreenOnMobile && isMobile}
      {...dialogProps}
    >
      {title !== undefined && (
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            pr: showCloseButton ? 1.5 : 3,
          }}
        >
          <span>{title}</span>
          {showCloseButton && (
            <IconButton
              size="small"
              onClick={handleClose}
              disabled={disableClose}
              aria-label={resolvedCloseLabel}
              sx={{ color: 'text.secondary', flexShrink: 0 }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          )}
        </DialogTitle>
      )}
      <DialogContent dividers={dividers}>{children}</DialogContent>
      {actions !== undefined && (
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2, pt: dividers ? 2 : 1 }}>
          {actions}
        </DialogActions>
      )}
    </Dialog>
  );
}
