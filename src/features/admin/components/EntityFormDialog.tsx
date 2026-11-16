import { useState, type FormEvent, type ReactNode } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Alert,
} from '@mui/material'
import { ConfirmDialog } from './ConfirmDialog'

export interface EntityFormDialogProps {
  open: boolean
  title: string
  submitLabel?: string
  cancelLabel?: string
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg'
  loading?: boolean
  dirty?: boolean
  errorMessage?: string | null
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>
  onClose: () => void
  children: ReactNode
}

export function EntityFormDialog({
  open,
  title,
  submitLabel = 'Lưu',
  cancelLabel = 'Hủy',
  maxWidth = 'sm',
  loading = false,
  dirty = false,
  errorMessage,
  onSubmit,
  onClose,
  children,
}: EntityFormDialogProps) {
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)

  const handleRequestClose = () => {
    if (loading) return
    if (dirty) {
      setConfirmDiscardOpen(true)
      return
    }
    onClose()
  }

  return (
    <>
      <Dialog open={open} onClose={handleRequestClose} maxWidth={maxWidth} fullWidth>
        <form onSubmit={onSubmit} noValidate>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent dividers>
            {errorMessage && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorMessage}
              </Alert>
            )}
            {children}
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={handleRequestClose} disabled={loading} color="inherit">
              {cancelLabel}
            </Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Đang lưu…' : submitLabel}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Bỏ thay đổi?"
        description="Bạn có thay đổi chưa lưu. Đóng hộp thoại sẽ mất các thay đổi này."
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Tiếp tục sửa"
        destructive
        onConfirm={() => {
          setConfirmDiscardOpen(false)
          onClose()
        }}
        onClose={() => setConfirmDiscardOpen(false)}
      />
    </>
  )
}
