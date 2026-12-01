import { useState } from 'react'
import { Alert, Box, Button, Card, CardContent, Chip, Stack, TextField, Typography } from '@mui/material'
import axios from 'axios'
import {
  PageHeader,
  QueryEmptyState,
  QueryErrorState,
  QueryLoadingState,
  extractApiErrorMessage,
  hasAdminPermission,
  useAdminToast,
} from '@/features/admin'
import { useAiHubAuth } from '@/features/ai-hub/auth-context'
import { usePairRuntime, useRuntimes, useRuntimeTools } from '../api'
import type { AgentFlowRuntime } from '../types'
import { isRuntimeOnline } from '../schemas'

function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)
}

function RuntimeCard({ runtime }: { runtime: AgentFlowRuntime }) {
  const tools = useRuntimeTools(runtime.id)
  const online = isRuntimeOnline(runtime.last_heartbeat)

  return (
    <Card component="article" variant="outlined" sx={{ minWidth: 0, borderRadius: 1.5 }}>
      <CardContent>
        <Stack spacing={1.5} sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
            <Typography variant="h6" component="h2" sx={{ overflowWrap: 'anywhere' }}>
              {runtime.name}
            </Typography>
            <Chip
              size="small"
              color={online ? 'success' : 'default'}
              label={online ? 'Online' : 'Offline'}
              aria-label={`Runtime ${runtime.name}: ${online ? 'online' : 'offline'}`}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
            ID: {runtime.id}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Heartbeat gần nhất:{' '}
            {runtime.last_heartbeat
              ? new Date(runtime.last_heartbeat).toLocaleString()
              : 'Chưa có heartbeat'}
          </Typography>
          <Box>
            <Typography variant="subtitle2" component="h3" sx={{ mb: 0.75 }}>
              Tools khả dụng
            </Typography>
            {tools.isLoading ? (
              <Typography variant="body2" color="text.secondary" role="status">
                Đang tải tools…
              </Typography>
            ) : tools.isError ? (
              <Typography variant="body2" color="error">
                {isUnauthorized(tools.error)
                  ? 'Bạn không có quyền xem tools của runtime này.'
                  : 'Không thể tải tools khả dụng.'}
              </Typography>
            ) : tools.data?.tools.length ? (
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {tools.data.tools.map((tool) => (
                  <Chip key={tool} size="small" variant="outlined" label={tool} />
                ))}
              </Stack>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Runtime chưa công bố tools nào.
              </Typography>
            )}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function RuntimesPage() {
  const { identity } = useAiHubAuth()
  const canWrite = hasAdminPermission(identity, 'agentflow.resources.write')
  const { showError, showSuccess } = useAdminToast()
  const runtimes = useRuntimes()
  const pairRuntime = usePairRuntime()
  const [name, setName] = useState('local-windows')
  const [pairingToken, setPairingToken] = useState<string | null>(null)

  const handlePair = async () => {
    try {
      const response = await pairRuntime.mutateAsync(name.trim() || 'local-windows')
      setPairingToken(response.pairing_token)
      pairRuntime.reset()
      showSuccess('Runtime đã ghép nối. Lưu pairing token ngay bây giờ.')
    } catch (error) {
      showError(extractApiErrorMessage(error, 'Không thể ghép nối runtime.'))
    }
  }

  if (runtimes.isLoading) return <QueryLoadingState />
  if (runtimes.isError) {
    if (isUnauthorized(runtimes.error)) {
      return <Alert severity="error">Bạn không có quyền truy cập danh sách runtimes.</Alert>
    }
    return (
      <QueryErrorState
        message="Không thể tải danh sách runtimes."
        onRetry={() => void runtimes.refetch()}
      />
    )
  }

  return (
    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
      <PageHeader
        title="Runtimes"
        description="Trạng thái daemon local, heartbeat và các tools được hỗ trợ."
      />
      {canWrite && (
        <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
          <CardContent>
            <Stack
              component="form"
              spacing={1.5}
              onSubmit={(event) => {
                event.preventDefault()
                void handlePair()
              }}
            >
              <Typography variant="h6" component="h2">
                Ghép nối runtime
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField
                  label="Tên runtime"
                  size="small"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  inputProps={{ maxLength: 100 }}
                  fullWidth
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={pairRuntime.isPending || !name.trim()}
                  sx={{ flexShrink: 0 }}
                >
                  {pairRuntime.isPending ? 'Đang ghép nối…' : 'Pair runtime'}
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      )}
      {pairingToken && (
        <Alert
          severity="warning"
          onClose={() => setPairingToken(null)}
          sx={{ minWidth: 0, '& .MuiAlert-message': { minWidth: 0, width: '100%' } }}
        >
          <Stack spacing={0.75}>
            <Typography fontWeight={700}>Pairing token — chỉ hiển thị lần này</Typography>
            <Typography
              component="code"
              sx={{ overflowWrap: 'anywhere', userSelect: 'all', fontFamily: 'monospace' }}
            >
              {pairingToken}
            </Typography>
            <Typography variant="body2">
              Lưu token vào cấu hình daemon an toàn; token sẽ không xuất hiện lại sau khi đóng thông báo.
            </Typography>
          </Stack>
        </Alert>
      )}
      {runtimes.data?.length ? (
        <Stack spacing={1.5}>
          {runtimes.data.map((runtime) => (
            <RuntimeCard key={runtime.id} runtime={runtime} />
          ))}
        </Stack>
      ) : (
        <QueryEmptyState message="Chưa có runtime nào được ghép nối." />
      )}
    </Stack>
  )
}
