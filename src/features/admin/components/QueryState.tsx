import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material'

interface QueryLoadingStateProps {
  message?: string
}

export function QueryLoadingState({ message = 'Đang tải…' }: QueryLoadingStateProps) {
  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      spacing={1.5}
      sx={{ py: 5, px: 2 }}
      role="status"
      aria-live="polite"
    >
      <CircularProgress size={28} aria-label={message} />
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Stack>
  )
}

interface QueryEmptyStateProps {
  message: string
  actionLabel?: string
  onAction?: () => void
}

export function QueryEmptyState({ message, actionLabel, onAction }: QueryEmptyStateProps) {
  return (
    <Box
      sx={{
        py: 5,
        px: 3,
        textAlign: 'center',
        borderRadius: 1.5,
        border: '1px dashed',
        borderColor: 'divider',
      }}
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: actionLabel && onAction ? 2 : 0 }}>
        {message}
      </Typography>
      {actionLabel && onAction && (
        <Button size="small" variant="contained" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Box>
  )
}

interface QueryErrorStateProps {
  message?: string
  onRetry?: () => void
  retryLabel?: string
}

export function QueryErrorState({
  message = 'Không thể tải dữ liệu.',
  onRetry,
  retryLabel = 'Thử lại',
}: QueryErrorStateProps) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  )
}

interface QueryUnauthorizedStateProps {
  message?: string
}

export function QueryUnauthorizedState({
  message = 'Bạn không có quyền truy cập mục này.',
}: QueryUnauthorizedStateProps) {
  return <Alert severity="warning">{message}</Alert>
}
