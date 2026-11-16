import { Box, Card, CardActionArea, CardContent, Chip, Grid, Stack, Typography, useTheme } from '@mui/material';
import {
  CloudQueueOutlined as CloudIcon,
  HubOutlined as HubIcon,
  InsightsOutlined as InsightsIcon,
  SpeedOutlined as SpeedIcon,
  VpnKeyOutlined as KeyIcon,
  AltRouteOutlined as RoutingIcon,
  ArrowForward as ArrowForwardIcon,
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
      to: '/admin/ai-hub/providers',
      icon: <CloudIcon sx={{ fontSize: 24, color: '#38bdf8' }} />,
      bg: 'rgba(56, 189, 248, 0.12)',
    },
    {
      label: t('Tài khoản kết nối', 'Connected Accounts'),
      value: accounts.data?.length ?? 0,
      to: '/admin/ai-hub/accounts',
      icon: <HubIcon sx={{ fontSize: 24, color: '#818cf8' }} />,
      bg: 'rgba(129, 140, 248, 0.12)',
    },
    {
      label: t('Sự kiện sử dụng', 'Usage Events'),
      value: usage.data?.length ?? 0,
      to: '/admin/ai-hub/usage',
      icon: <InsightsIcon sx={{ fontSize: 24, color: '#10b981' }} />,
      bg: 'rgba(16, 185, 129, 0.12)',
    },
    {
      label: t('Trạng thái định mức', 'Quota Status'),
      value: quota.data?.status ?? 'ACTIVE',
      to: '/admin/ai-hub/quota-resets',
      icon: <SpeedIcon sx={{ fontSize: 24, color: '#f59e0b' }} />,
      bg: 'rgba(245, 158, 11, 0.12)',
    },
  ];

  const subResources = [
    {
      title: t('Nhà cung cấp AI', 'AI Providers'),
      description: t(
        'Danh sách nhà cung cấp mô hình đang kích hoạt trong hệ thống.',
        'Enabled model providers configured for this platform.',
      ),
      to: '/admin/ai-hub/providers',
      icon: <CloudIcon sx={{ fontSize: 22, color: '#38bdf8' }} />,
      accent: 'rgba(56, 189, 248, 0.14)',
    },
    {
      title: t('Tài khoản kết nối', 'Connected Accounts'),
      description: t(
        'Kiểm tra trạng thái kết nối và thông tin xác thực tài khoản nhà cung cấp.',
        'Inspect provider account states and credential status.',
      ),
      to: '/admin/ai-hub/accounts',
      icon: <HubIcon sx={{ fontSize: 22, color: '#818cf8' }} />,
      accent: 'rgba(129, 140, 248, 0.14)',
    },
    {
      title: t('Gateway API Keys', 'Gateway API Keys'),
      description: t(
        'Khởi tạo khóa truy cập Gateway theo phạm vi quyền của workspace.',
        'Generate scoped Gateway API keys for the active workspace.',
      ),
      to: '/admin/ai-hub/gateway-keys',
      icon: <KeyIcon sx={{ fontSize: 22, color: '#a855f7' }} />,
      accent: 'rgba(168, 85, 247, 0.14)',
    },
    {
      title: t('Lượt sử dụng & Định tuyến', 'Usage & Routing'),
      description: t(
        'Theo dõi lịch sử token tiêu thụ và chính sách định tuyến nhà cung cấp.',
        'Review token consumption history and provider routing policies.',
      ),
      to: '/admin/ai-hub/usage',
      icon: <RoutingIcon sx={{ fontSize: 22, color: '#10b981' }} />,
      accent: 'rgba(16, 185, 129, 0.14)',
    },
  ];

  const cardSurfaceSx = {
    borderRadius: '16px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(14px)',
    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.85)'}`,
    boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.25)' : '0 4px 18px rgba(15,23,42,0.04)',
    transition: 'transform 0.18s ease, border-color 0.18s ease',
    '&:hover': {
      transform: 'translateY(-2px)',
      borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.3)',
    },
  };

  return (
    <Stack spacing={2.5}>
      {/* Compact Header */}
      <Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="h5" component="h1" fontWeight={850} sx={{ letterSpacing: '-0.02em' }}>
            {t('Tổng quan quản trị', 'Admin Overview')}
          </Typography>
          <Chip
            size="small"
            label={`Workspace #${workspaceId}`}
            sx={{
              fontWeight: 700,
              fontSize: '0.72rem',
              bgcolor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(37, 99, 235, 0.08)',
              color: isDark ? '#38bdf8' : '#2563eb',
            }}
          />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
          {t(
            'Theo dõi nhanh trạng thái AI Hub, tài khoản kết nối, định mức và Gateway.',
            'At-a-glance status for AI Hub providers, connected accounts, quota, and Gateway.',
          )}
        </Typography>
      </Box>

      {/* KPI Stats Grid */}
      <Grid container spacing={2}>
        {statCards.map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.label}>
            <Card variant="outlined" sx={cardSurfaceSx}>
              <CardActionArea component={RouterLink} to={card.to} sx={{ borderRadius: '16px' }}>
                <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b', fontWeight: 700 }}>
                      {card.label}
                    </Typography>
                    <Typography variant="h5" fontWeight={900} sx={{ mt: 0.4, color: isDark ? '#f8fafc' : '#0f172a' }}>
                      {card.value}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      flexShrink: 0,
                      borderRadius: '12px',
                      bgcolor: card.bg,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {card.icon}
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Sub-resources not on main tab bar */}
      <Box>
        <Typography variant="subtitle2" fontWeight={800} color="text.secondary" sx={{ mb: 1.25, textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: '0.75rem' }}>
          {t('Tài nguyên & Cấu hình AI Hub', 'AI Hub Resources & Configuration')}
        </Typography>
        <Grid container spacing={2}>
          {subResources.map((item) => (
            <Grid item xs={12} sm={6} key={item.to}>
              <Card variant="outlined" sx={{ ...cardSurfaceSx, height: '100%' }}>
                <CardActionArea component={RouterLink} to={item.to} sx={{ height: '100%', borderRadius: '16px' }}>
                  <CardContent sx={{ p: 2, display: 'flex', alignItems: 'flex-start', gap: 1.75 }}>
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        flexShrink: 0,
                        borderRadius: '11px',
                        bgcolor: item.accent,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {item.icon}
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                        <Typography variant="subtitle2" fontWeight={800}>
                          {item.title}
                        </Typography>
                        <ArrowForwardIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      </Stack>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35, lineHeight: 1.45, fontSize: '0.82rem' }}>
                        {item.description}
                      </Typography>
                    </Box>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {(providers.data?.length ?? 0) === 0 ? (
        <AiHubEmptyState message={t('Chưa cấu hình nhà cung cấp AI nào trong workspace này.', 'No enabled AI providers are configured in this workspace.')} />
      ) : null}
    </Stack>
  );
}
