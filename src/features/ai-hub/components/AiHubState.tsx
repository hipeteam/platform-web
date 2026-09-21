import { Alert, CircularProgress, Stack, Typography } from '@mui/material'

export function AiHubLoadingState() {
  return <Stack alignItems="center" spacing={1} sx={{ py: 4 }}><CircularProgress size={24} aria-label="Loading AI Hub data" /><Typography color="text.secondary">Loading…</Typography></Stack>
}

export function AiHubEmptyState({ message = 'No AI Hub data is available.' }: { message?: string }) {
  return <Alert severity="info">{message}</Alert>
}

export function AiHubErrorState({ message = 'Unable to load AI Hub data.' }: { message?: string }) {
  return <Alert severity="error">{message}</Alert>
}

export function AiHubUnauthorizedState() {
  return <Alert severity="warning">Authentication is required to view AI Hub data.</Alert>
}
