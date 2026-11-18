import { Alert, Button, CircularProgress, Stack, Typography } from '@mui/material'

export function AiHubLoadingState() {
  return <Stack alignItems="center" spacing={1} sx={{ py: 4 }}><CircularProgress size={24} aria-label="Đang tải dữ liệu AI Gateway" /><Typography color="text.secondary">Đang tải…</Typography></Stack>
}

export function AiHubEmptyState({ message = 'Chưa có dữ liệu AI Gateway.' }: { message?: string }) {
  return <Alert severity="info">{message}</Alert>
}

export function AiHubErrorState({
  message = 'Không thể tải dữ liệu AI Gateway.',
  onRetry,
}: {
  message?: string
  onRetry?: () => void
}) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            Thử lại
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  )
}

export function AiHubUnauthorizedState() {
  return <Alert severity="warning">Bạn cần đăng nhập để xem dữ liệu AI Gateway.</Alert>
}
