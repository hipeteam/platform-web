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
  if (!query.data?.length) return <AiHubEmptyState message="No enabled providers are configured." />
  return <Stack spacing={2}><Typography variant="h4">Providers</Typography><Table aria-label="AI Hub providers"><TableHead><TableRow><TableCell>Name</TableCell><TableCell>Key</TableCell><TableCell>Status</TableCell></TableRow></TableHead><TableBody>{query.data.map((provider) => <TableRow key={provider.id}><TableCell>{provider.display_name}</TableCell><TableCell>{provider.key}</TableCell><TableCell><AiHubStatusChip status={provider.enabled ? 'ACTIVE' : 'DISABLED'} /></TableCell></TableRow>)}</TableBody></Table></Stack>
}

export function AiHubAccountsPage() {
  const { workspaceId } = useWorkspacePage()
  const query = useAiHubAccounts(workspaceId)
  if (workspaceId === null) return <AiHubUnauthorizedState />
  if (query.isLoading) return <AiHubLoadingState />
  if (query.isError) return <AiHubErrorState />
  if (!query.data?.length) return <AiHubEmptyState message="No provider accounts are configured." />
  return <Stack spacing={2}><Typography variant="h4">Accounts</Typography><Table aria-label="AI Hub accounts"><TableHead><TableRow><TableCell>Name</TableCell><TableCell>Provider</TableCell><TableCell>State</TableCell><TableCell>Credential</TableCell></TableRow></TableHead><TableBody>{query.data.map((account) => <TableRow key={account.id}><TableCell>{account.name}</TableCell><TableCell>{account.provider_id}</TableCell><TableCell><AiHubStatusChip status={account.state} /></TableCell><TableCell>{account.credential_status}</TableCell></TableRow>)}</TableBody></Table></Stack>
}

export function AiHubUsagePage() {
  const { workspaceId } = useWorkspacePage()
  const usage = useAiHubUsage(workspaceId)
  const quota = useAiHubQuota(workspaceId)
  if (workspaceId === null) return <AiHubUnauthorizedState />
  if (usage.isLoading || quota.isLoading) return <AiHubLoadingState />
  if (usage.isError || quota.isError) return <AiHubErrorState />
  return <Stack spacing={2}><Typography variant="h4">Usage</Typography><Card><CardContent><Typography>Quota status: {quota.data?.status ?? 'UNKNOWN'}</Typography><Typography color="text.secondary">Source: {quota.data?.source ?? 'UNKNOWN'}</Typography></CardContent></Card>{usage.data?.length ? <Table aria-label="AI Hub usage"><TableHead><TableRow><TableCell>Model</TableCell><TableCell>Source</TableCell><TableCell>Status</TableCell><TableCell>Tokens</TableCell></TableRow></TableHead><TableBody>{usage.data.map((event) => <TableRow key={event.id}><TableCell>{event.model}</TableCell><TableCell>{event.source}</TableCell><TableCell>{event.status}</TableCell><TableCell>{(event.input_tokens ?? 0) + (event.output_tokens ?? 0)}</TableCell></TableRow>)}</TableBody></Table> : <AiHubEmptyState message="No usage events have been recorded." />}</Stack>
}

export function AiHubRoutingPage() {
  return <Alert severity="info">Routing is policy-controlled. Automatic account fallback is disabled unless an explicit provider policy permits it.</Alert>
}

export function AiHubActivityPage() {
  return <Alert severity="info">Activity is workspace-scoped and available through the AI Hub activity API.</Alert>
}
