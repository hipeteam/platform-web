import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  /** Khi truyền giá trị, user phải nhập đúng chuỗi này mới bấm xác nhận được */
  requireConfirmText?: string
  loading?: boolean
  onConfirm: () => void | Promise<void>
  onClose: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  destructive = false,
  requireConfirmText,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [typedText, setTypedText] = useState('')

  const matchesRequired = !requireConfirmText || typedText.trim() === requireConfirmText

  const handleClose = () => {
    if (loading) return
    setTypedText('')
    onClose()
  }

  const handleConfirm = async () => {
    if (!matchesRequired || loading) return
    await onConfirm()
    setTypedText('')
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: requireConfirmText ? 2 : 0 }}>
          {description}
        </DialogContentText>
        {requireConfirmText && (
          <TextField
            autoFocus
            fullWidth
            size="small"
            label={`Nhập "${requireConfirmText}" để xác nhận`}
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            disabled={loading}
          />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} disabled={loading} color="inherit">
          {cancelLabel}
        </Button>
        <Button
          onClick={handleConfirm}
          variant="contained"
          color={destructive ? 'error' : 'primary'}
          disabled={!matchesRequired || loading}
        >
          {loading ? 'Đang xử lý…' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
