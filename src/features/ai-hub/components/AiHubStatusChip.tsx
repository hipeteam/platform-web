import { Chip } from '@mui/material'

const colors = {
  AVAILABLE: 'success',
  ACTIVE: 'success',
  UNKNOWN: 'default',
  DISABLED: 'error',
  COOLDOWN: 'warning',
  BUSY: 'warning',
} as const

export function AiHubStatusChip({ status }: { status: string }) {
  const color = colors[status as keyof typeof colors] ?? 'default'
  return <Chip size="small" label={status} color={color} variant="outlined" />
}
