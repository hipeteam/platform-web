import { Chip, type ChipProps } from '@mui/material'

type StatusColor = ChipProps['color']

const STATUS_META: Record<string, { color: StatusColor; labelVi: string }> = {
  // AgentFlow Run & Step
  pending: { color: 'default', labelVi: 'Chờ xử lý' },
  running: { color: 'primary', labelVi: 'Đang chạy' },
  paused: { color: 'warning', labelVi: 'Tạm dừng' },
  waiting_approval: { color: 'warning', labelVi: 'Chờ duyệt' },
  completed: { color: 'success', labelVi: 'Hoàn thành' },
  failed: { color: 'error', labelVi: 'Thất bại' },
  cancelled: { color: 'default', labelVi: 'Đã hủy' },
  retrying: { color: 'warning', labelVi: 'Đang thử lại' },
  skipped: { color: 'default', labelVi: 'Bỏ qua' },
  // Approvals
  approved: { color: 'success', labelVi: 'Đã duyệt' },
  rejected: { color: 'error', labelVi: 'Từ chối' },
  // Runtime & connections
  connected: { color: 'success', labelVi: 'Đã kết nối' },
  disconnected: { color: 'default', labelVi: 'Chưa kết nối' },
  // Boolean / generic
  enabled: { color: 'success', labelVi: 'Đang bật' },
  disabled: { color: 'default', labelVi: 'Đã tắt' },
  active: { color: 'success', labelVi: 'Hoạt động' },
  inactive: { color: 'default', labelVi: 'Không hoạt động' },
  // AI Hub
  available: { color: 'success', labelVi: 'Sẵn sàng' },
  busy: { color: 'warning', labelVi: 'Đang bận' },
  cooldown: { color: 'warning', labelVi: 'Tạm nghỉ' },
  error: { color: 'error', labelVi: 'Lỗi' },
  exhausted: { color: 'error', labelVi: 'Đã hết' },
  unknown: { color: 'default', labelVi: 'Chưa rõ' },
  // Risk levels
  low: { color: 'default', labelVi: 'Thấp' },
  medium: { color: 'info', labelVi: 'Trung bình' },
  high: { color: 'warning', labelVi: 'Cao' },
  critical: { color: 'error', labelVi: 'Nghiêm trọng' },
}

export interface StatusChipProps {
  status: string
  label?: string
  size?: ChipProps['size']
}

export function StatusChip({ status, label, size = 'small' }: StatusChipProps) {
  const key = status.toLowerCase()
  const meta = STATUS_META[key]
  return (
    <Chip
      size={size}
      variant="outlined"
      color={meta?.color ?? 'default'}
      label={label ?? meta?.labelVi ?? status}
      sx={{ fontWeight: 600 }}
    />
  )
}
