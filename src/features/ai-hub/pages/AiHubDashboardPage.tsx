import { Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { useAiHubAccounts, useAiHubProviders, useAiHubQuota, useAiHubUsage } from '../api';
import { useAiHubWorkspace } from '../workspace-context';
import { AiHubEmptyState, AiHubErrorState, AiHubLoadingState, AiHubUnauthorizedState } from '../components/AiHubState';
import { useLanguage } from '@/lib/language-context';

export function AiHubDashboardPage() {
  const { workspaceId } = useAiHubWorkspace();
  const { t } = useLanguage();
  const providers = useAiHubProviders();
  const accounts = useAiHubAccounts(workspaceId);
  const usage = useAiHubUsage(workspaceId);
  const quota = useAiHubQuota(workspaceId);

  if (workspaceId === null) return <AiHubUnauthorizedState />;
  if ([providers, accounts, usage, quota].some((query) => query.isLoading)) return <AiHubLoadingState />;
  if ([providers, accounts, usage, quota].some((query) => query.isError)) return <AiHubErrorState />;

  const cards = [
    [t('Nhà cung cấp', 'Providers'), providers.data?.length ?? 0],
    [t('Tài khoản kết nối', 'Accounts'), accounts.data?.length ?? 0],
    [t('Sự kiện sử dụng', 'Usage Events'), usage.data?.length ?? 0],
    [t('Trạng thái định mức', 'Quota Status'), quota.data?.status ?? 'UNKNOWN'],
  ];

  return (
    <Stack spacing={3}>
      <Typography variant="h4">{t('Bảng điều khiển AI Hub', 'AI Hub Dashboard')}</Typography>
      <Grid container spacing={2}>
        {cards.map(([label, value]) => (
          <Grid item xs={12} sm={6} md={3} key={label as string}>
            <Card>
              <CardContent>
                <Typography color="text.secondary">{label}</Typography>
                <Typography variant="h5">{value}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      {(providers.data?.length ?? 0) === 0 ? (
        <AiHubEmptyState message={t('Chưa cấu hình nhà cung cấp nào.', 'No enabled providers are configured.')} />
      ) : null}
    </Stack>
  );
}
