import { Chip } from '@mui/material'

const colors = {
  AVAILABLE: 'success',
  ACTIVE: 'success',
  UNKNOWN: 'default',
  DISABLED: 'error',
  COOLDOWN: 'warning',
  BUSY: 'warning',
  ERROR: 'error',
  EXHAUSTED: 'error',
} as const

export function AiHubStatusChip({ status }: { status: string }) {
  const color = colors[status as keyof typeof colors] ?? 'default'
  const labels: Record<string, string> = {
    AVAILABLE: 'Sẵn sàng',
    ACTIVE: 'Hoạt động',
    BUSY: 'Đang bận',
    DISABLED: 'Đã tắt',
    ERROR: 'Lỗi',
    EXHAUSTED: 'Đã hết',
    COOLDOWN: 'Tạm nghỉ',
    UNKNOWN: 'Chưa rõ',
  }
  return <Chip size="small" label={labels[status] ?? status} color={color} variant="outlined" />
}
