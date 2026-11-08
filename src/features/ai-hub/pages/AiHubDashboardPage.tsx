import { Box, Button, Card, CardContent, Grid, Stack, Typography, useTheme } from '@mui/material';
import {
  SmartToyOutlined as SmartToyIcon,
  ManageAccountsOutlined as ManageAccountsIcon,
  CloudQueueOutlined as CloudIcon,
  HubOutlined as HubIcon,
  InsightsOutlined as InsightsIcon,
  SpeedOutlined as SpeedIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { useAiHubAccounts, useAiHubProviders, useAiHubQuota, useAiHubUsage } from '../api';
import { useAiHubWorkspace } from '../workspace-context';
import { AiHubEmptyState, AiHubErrorState, AiHubLoadingState, AiHubUnauthorizedState } from '../components/AiHubState';
import { useLanguage } from '@/lib/language-context';

export function AiHubDashboardPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { workspaceId } = useAiHubWorkspace();
  const { t } = useLanguage();
  const providers = useAiHubProviders();
  const accounts = useAiHubAccounts(workspaceId ?? 1);
  const usage = useAiHubUsage(workspaceId ?? 1);
  const quota = useAiHubQuota(workspaceId ?? 1);

  if (workspaceId === null) return <AiHubUnauthorizedState />;
  if ([providers, accounts, usage, quota].some((query) => query.isLoading)) return <AiHubLoadingState />;
  if ([providers, accounts, usage, quota].some((query) => query.isError)) return <AiHubErrorState />;

  const statCards = [
    {
      label: t('Nhà cung cấp AI', 'AI Providers'),
      value: providers.data?.length ?? 0,
      icon: <CloudIcon sx={{ fontSize: 28, color: '#38bdf8' }} />,
      bg: 'rgba(56, 189, 248, 0.1)',
    },
    {
      label: t('Tài khoản kết nối', 'Connected Accounts'),
      value: accounts.data?.length ?? 0,
      icon: <HubIcon sx={{ fontSize: 28, color: '#818cf8' }} />,
      bg: 'rgba(129, 140, 248, 0.1)',
    },
    {
      label: t('Sự kiện sử dụng', 'Usage Events'),
      value: usage.data?.length ?? 0,
      icon: <InsightsIcon sx={{ fontSize: 28, color: '#10b981' }} />,
      bg: 'rgba(16, 185, 129, 0.1)',
    },
    {
      label: t('Trạng thái định mức', 'Quota Status'),
      value: quota.data?.status ?? 'ACTIVE',
      icon: <SpeedIcon sx={{ fontSize: 28, color: '#f59e0b' }} />,
      bg: 'rgba(245, 158, 11, 0.1)',
    },
  ];

  return (
    <Stack spacing={3.5}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h4" fontWeight={850} sx={{ letterSpacing: '-0.02em' }}>
            {t('AI Hub', 'AI Hub')}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: '0.92rem' }}>
            {t(
              'Tổng quan nhà cung cấp, tài khoản, quota và lượt dùng.',
              'Providers, accounts, quota, and usage at a glance.'
            )}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            component={RouterLink}
            to="/admin/ai-hub/quota-resets"
            variant="contained"
            startIcon={<SmartToyIcon />}
            sx={{
              background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
              fontWeight: 800,
              borderRadius: '12px',
              px: 2,
            }}
          >
            {t('Quản lý AI Agent', 'Manage AI Agents')}
          </Button>
          <Button
            component={RouterLink}
            to="/admin/ai-hub/users"
            variant="outlined"
            startIcon={<ManageAccountsIcon />}
            sx={{
              borderRadius: '12px',
              fontWeight: 700,
            }}
          >
            {t('Người dùng', 'Users')}
          </Button>
        </Stack>
      </Box>

      {/* KPI Stats Grid */}
      <Grid container spacing={2}>
        {statCards.map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.label}>
            <Card
              variant="outlined"
              sx={{
                borderRadius: 3,
                p: 1,
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#ffffff',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.8)'}`,
                boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.2)' : '0 2px 12px rgba(0,0,0,0.03)',
              }}
            >
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b', fontWeight: 650 }}>
                    {card.label}
                  </Typography>
                  <Typography variant="h4" fontWeight={900} sx={{ mt: 0.5, color: isDark ? '#f8fafc' : '#0f172a' }}>
                    {card.value}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2.5,
                    bgcolor: card.bg,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {card.icon}
                </Box>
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
