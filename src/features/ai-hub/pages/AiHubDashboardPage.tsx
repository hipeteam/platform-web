import { Card, CardContent, Grid, Stack, Typography } from '@mui/material'
import { useAiHubAccounts, useAiHubProviders, useAiHubQuota, useAiHubUsage } from '../api'
import { useAiHubWorkspace } from '../workspace-context'
import { AiHubEmptyState, AiHubErrorState, AiHubLoadingState, AiHubUnauthorizedState } from '../components/AiHubState'

export function AiHubDashboardPage() {
  const { workspaceId } = useAiHubWorkspace()
  const providers = useAiHubProviders()
  const accounts = useAiHubAccounts(workspaceId)
  const usage = useAiHubUsage(workspaceId)
  const quota = useAiHubQuota(workspaceId)
  if (workspaceId === null) return <AiHubUnauthorizedState />
  if ([providers, accounts, usage, quota].some((query) => query.isLoading)) return <AiHubLoadingState />
  if ([providers, accounts, usage, quota].some((query) => query.isError)) return <AiHubErrorState />
  const cards = [
    ['Providers', providers.data?.length ?? 0],
    ['Accounts', accounts.data?.length ?? 0],
    ['Usage events', usage.data?.length ?? 0],
    ['Quota status', quota.data?.status ?? 'UNKNOWN'],
  ]
  return <Stack spacing={3}>
    <Typography variant="h4">AI Hub</Typography>
    <Grid container spacing={2}>{cards.map(([label, value]) => <Grid item xs={12} sm={6} md={3} key={label as string}><Card><CardContent><Typography color="text.secondary">{label}</Typography><Typography variant="h5">{value}</Typography></CardContent></Card></Grid>)}</Grid>
    {(providers.data?.length ?? 0) === 0 ? <AiHubEmptyState message="No enabled providers are configured." /> : null}
  </Stack>
}
