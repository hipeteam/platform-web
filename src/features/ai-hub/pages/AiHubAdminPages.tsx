import { Alert, Card, CardContent, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useAiHubAccounts, useAiHubProviders, useAiHubQuota, useAiHubUsage } from '../api'
import { useAiHubWorkspace } from '../workspace-context'
import { AiHubEmptyState, AiHubErrorState, AiHubLoadingState, AiHubUnauthorizedState } from '../components/AiHubState'
import { AiHubStatusChip } from '../components/AiHubStatusChip'

function useWorkspacePage() {
  const { workspaceId } = useAiHubWorkspace()
  return { workspaceId }
}

export function AiHubProvidersPage() {
  const query = useAiHubProviders()
  if (query.isLoading) return <AiHubLoadingState />
  if (query.isError) return <AiHubErrorState />
  if (!query.data?.length) return <AiHubEmptyState message="Chưa cấu hình nhà cung cấp." />
  return <Stack spacing={2}><Typography variant="h4">Nhà cung cấp</Typography><Table aria-label="Nhà cung cấp AI Hub"><TableHead><TableRow><TableCell>Tên</TableCell><TableCell>Mã</TableCell><TableCell>Trạng thái</TableCell></TableRow></TableHead><TableBody>{query.data.map((provider) => <TableRow key={provider.id}><TableCell>{provider.display_name}</TableCell><TableCell>{provider.key}</TableCell><TableCell><AiHubStatusChip status={provider.enabled ? 'ACTIVE' : 'DISABLED'} /></TableCell></TableRow>)}</TableBody></Table></Stack>
}

export function AiHubAccountsPage() {
  const { workspaceId } = useWorkspacePage()
  const query = useAiHubAccounts(workspaceId)
  if (workspaceId === null) return <AiHubUnauthorizedState />
  if (query.isLoading) return <AiHubLoadingState />
  if (query.isError) return <AiHubErrorState />
  if (!query.data?.length) return <AiHubEmptyState message="Chưa cấu hình tài khoản nhà cung cấp." />
  return <Stack spacing={2}><Typography variant="h4">Tài khoản kết nối</Typography><Table aria-label="Tài khoản AI Hub"><TableHead><TableRow><TableCell>Tên</TableCell><TableCell>Nhà cung cấp</TableCell><TableCell>Trạng thái</TableCell><TableCell>Thông tin xác thực</TableCell></TableRow></TableHead><TableBody>{query.data.map((account) => <TableRow key={account.id}><TableCell>{account.name}</TableCell><TableCell>{account.provider_id}</TableCell><TableCell><AiHubStatusChip status={account.state} /></TableCell><TableCell>{account.credential_status}</TableCell></TableRow>)}</TableBody></Table></Stack>
}

export function AiHubUsagePage() {
  const { workspaceId } = useWorkspacePage()
  const usage = useAiHubUsage(workspaceId)
  const quota = useAiHubQuota(workspaceId)
  if (workspaceId === null) return <AiHubUnauthorizedState />
  if (usage.isLoading || quota.isLoading) return <AiHubLoadingState />
  if (usage.isError || quota.isError) return <AiHubErrorState />
  return <Stack spacing={2}><Typography variant="h4">Lượt sử dụng</Typography><Card><CardContent><Typography>Quota: {quota.data?.status ?? 'Chưa rõ'}</Typography><Typography color="text.secondary">Nguồn: {quota.data?.source ?? 'Chưa rõ'}</Typography></CardContent></Card>{usage.data?.length ? <Table aria-label="Lượt sử dụng AI Hub"><TableHead><TableRow><TableCell>Model</TableCell><TableCell>Nguồn</TableCell><TableCell>Trạng thái</TableCell><TableCell>Token</TableCell></TableRow></TableHead><TableBody>{usage.data.map((event) => <TableRow key={event.id}><TableCell>{event.model}</TableCell><TableCell>{event.source}</TableCell><TableCell>{event.status}</TableCell><TableCell>{(event.input_tokens ?? 0) + (event.output_tokens ?? 0)}</TableCell></TableRow>)}</TableBody></Table> : <AiHubEmptyState message="Chưa có lượt sử dụng." />}</Stack>
}

export function AiHubRoutingPage() {
  return <Alert severity="info">Định tuyến theo chính sách nhà cung cấp. Tự chuyển tài khoản chỉ bật khi được cho phép.</Alert>
}

export function AiHubActivityPage() {
  return <Alert severity="info">Nhật ký hoạt động được giới hạn theo workspace.</Alert>
}
