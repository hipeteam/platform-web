import { Alert, CircularProgress, Stack, Typography } from '@mui/material'

export function AiHubLoadingState() {
  return <Stack alignItems="center" spacing={1} sx={{ py: 4 }}><CircularProgress size={24} aria-label="Đang tải dữ liệu AI Hub" /><Typography color="text.secondary">Đang tải…</Typography></Stack>
}

export function AiHubEmptyState({ message = 'Chưa có dữ liệu AI Hub.' }: { message?: string }) {
  return <Alert severity="info">{message}</Alert>
}

export function AiHubErrorState({ message = 'Không thể tải dữ liệu AI Hub.' }: { message?: string }) {
  return <Alert severity="error">{message}</Alert>
}

export function AiHubUnauthorizedState() {
  return <Alert severity="warning">Bạn cần đăng nhập để xem dữ liệu AI Hub.</Alert>
}
