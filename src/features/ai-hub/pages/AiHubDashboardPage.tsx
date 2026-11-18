import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AltRouteOutlined as RoutingIcon,
  Check as CheckIcon,
  CloudQueueOutlined as CloudIcon,
  ContentCopy as CopyIcon,
  HubOutlined as HubIcon,
  InsightsOutlined as InsightsIcon,
  PlayArrowOutlined as PlayIcon,
  SpeedOutlined as SpeedIcon,
  VpnKeyOutlined as KeyIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import {
  getAiHubApiBaseUrl,
  runAiHubPlaygroundChat,
  useAiHubAccounts,
  useAiHubCombos,
  useAiHubProviders,
  useAiHubQuota,
  useAiHubUsage,
} from '../api';
import type { AiHubPlaygroundResponse } from '../types';
import { useAiHubWorkspace } from '../workspace-context';
import {
  AiHubEmptyState,
  AiHubErrorState,
  AiHubLoadingState,
  AiHubUnauthorizedState,
} from '../components/AiHubState';
import { AiHubStatusChip } from '../components/AiHubStatusChip';
import { extractApiErrorMessage } from '@/features/admin';
import { useLanguage } from '@/lib/language-context';

function extractModels(capabilities: Record<string, unknown> | undefined): string[] {
  const raw = capabilities?.models;
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string');
}

function formatTokenCount(total: number): string {
  if (total >= 1_000_000) return `${(total / 1_000_000).toFixed(1)}M`;
  if (total >= 1_000) return `${(total / 1_000).toFixed(1)}K`;
  return String(total);
}

export function AiHubDashboardPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { workspaceId } = useAiHubWorkspace();
  const { t } = useLanguage();
  const providers = useAiHubProviders();
  const accounts = useAiHubAccounts(workspaceId ?? 1);
  const usage = useAiHubUsage(workspaceId ?? 1);
  const quota = useAiHubQuota(workspaceId ?? 1);
  const combos = useAiHubCombos(workspaceId ?? 1);

  const [snippetTab, setSnippetTab] = useState<'curl' | 'js' | 'ide' | 'claude'>('curl');
  const [copiedKey, setCopiedKey] = useState<'url' | 'snippet' | null>(null);

  const [pgModel, setPgModel] = useState('');
  const [pgTokenSaver, setPgTokenSaver] = useState<'off' | 'rtk' | 'caveman'>('off');
  const [pgPrompt, setPgPrompt] = useState('');
  const [pgLoading, setPgLoading] = useState(false);
  const [pgError, setPgError] = useState<string | null>(null);
  const [pgResult, setPgResult] = useState<AiHubPlaygroundResponse | null>(null);

  const providerList = useMemo(() => providers.data ?? [], [providers.data]);
  const accountList = useMemo(() => accounts.data ?? [], [accounts.data]);
  const usageList = useMemo(() => usage.data ?? [], [usage.data]);
  const comboList = useMemo(() => combos.data ?? [], [combos.data]);

  const modelChoices = useMemo(() => {
    const out: string[] = [];
    for (const c of comboList) {
      if (c.enabled && !out.includes(c.name)) out.push(c.name);
    }
    for (const p of providerList) {
      if (!p.enabled) continue;
      for (const m of extractModels(p.capabilities_json)) {
        if (!out.includes(m)) out.push(m);
      }
    }
    return out.length > 0 ? out : ['gpt-4o-mini'];
  }, [comboList, providerList]);

  if (workspaceId === null) return <AiHubUnauthorizedState />;
  if ([providers, accounts, usage, quota].some((query) => query.isLoading)) return <AiHubLoadingState />;
  if ([providers, accounts, usage, quota].some((query) => query.isError)) {
    return (
      <AiHubErrorState
        onRetry={() => {
          void providers.refetch();
          void accounts.refetch();
          void usage.refetch();
          void quota.refetch();
        }}
      />
    );
  }

  const enabledProvidersCount = providerList.filter((p) => p.enabled).length;
  const activeAccountsCount = accountList.filter((a) => a.enabled).length;
  const totalTokens = usageList.reduce(
    (sum, ev) => sum + (ev.input_tokens ?? 0) + (ev.output_tokens ?? 0),
    0,
  );
  const firstModel = modelChoices[0] ?? 'gpt-4o-mini';
  const selectedModel = pgModel && modelChoices.includes(pgModel) ? pgModel : firstModel;

  const gatewayBaseUrl = `${getAiHubApiBaseUrl().replace(/\/+$/, '')}/v1`;
  const anthropicBaseUrl = gatewayBaseUrl.replace(/\/v1$/, '');
  const snippets: Record<'curl' | 'js' | 'ide' | 'claude', string> = {
    curl: `curl ${gatewayBaseUrl}/chat/completions \\
  -H "Authorization: Bearer <YOUR_GATEWAY_KEY>" \\
  -H "x-token-saver: rtk" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"${firstModel}","messages":[{"role":"user","content":"Hello"}]}'`,
    js: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${gatewayBaseUrl}",
  apiKey: "<YOUR_GATEWAY_KEY>",
});`,
    ide: `// Cursor / Cline / Continue
Base URL: ${gatewayBaseUrl}
API Key:  <YOUR_GATEWAY_KEY>
Model:    ${firstModel}`,
    claude: `# Claude Code (Anthropic Messages API)
export ANTHROPIC_BASE_URL="${anthropicBaseUrl}"
export ANTHROPIC_API_KEY="<YOUR_GATEWAY_KEY>"
export ANTHROPIC_MODEL="${firstModel}"
claude`,
  };

  const handleCopy = async (kind: 'url' | 'snippet', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const handlePlaygroundRun = async () => {
    if (!pgPrompt.trim()) return;
    setPgLoading(true);
    setPgError(null);
    try {
      const res = await runAiHubPlaygroundChat({
        workspace_id: workspaceId,
        model: selectedModel,
        prompt: pgPrompt.trim(),
        token_saver: pgTokenSaver,
      });
      setPgResult(res);
    } catch (err) {
      setPgError(extractApiErrorMessage(err, 'Không thể gọi model qua AI Gateway.'));
    } finally {
      setPgLoading(false);
    }
  };

  const cardSurfaceSx = {
    borderRadius: '16px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(14px)',
    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.85)'}`,
    boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.25)' : '0 4px 18px rgba(15,23,42,0.04)',
  };

  const statCards = [
    {
      label: t('Providers hoạt động', 'Active Providers'),
      value: `${enabledProvidersCount} / ${providerList.length}`,
      to: '/admin/ai-hub/providers',
      icon: <CloudIcon sx={{ fontSize: 22, color: '#38bdf8' }} />,
      bg: 'rgba(56, 189, 248, 0.12)',
    },
    {
      label: t('Tài khoản kết nối', 'Connected Accounts'),
      value: `${activeAccountsCount} / ${accountList.length}`,
      to: '/admin/ai-hub/accounts',
      icon: <HubIcon sx={{ fontSize: 22, color: '#818cf8' }} />,
      bg: 'rgba(129, 140, 248, 0.12)',
    },
    {
      label: t('Tokens / Requests', 'Tokens / Requests'),
      value: `${formatTokenCount(totalTokens)} · ${usageList.length}`,
      to: '/admin/ai-hub/usage',
      icon: <InsightsIcon sx={{ fontSize: 22, color: '#10b981' }} />,
      bg: 'rgba(16, 185, 129, 0.12)',
    },
    {
      label: t('Định mức Gateway', 'Gateway Quota'),
      value: quota.data?.status ?? 'ACTIVE',
      to: '/admin/ai-hub/quota-resets',
      icon: <SpeedIcon sx={{ fontSize: 22, color: '#f59e0b' }} />,
      bg: 'rgba(245, 158, 11, 0.12)',
    },
  ];

  return (
    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
      {/* Header + Quick Actions */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={1.5}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h5" component="h1" fontWeight={850} sx={{ letterSpacing: '-0.02em' }}>
              AI Gateway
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
            <Chip
              size="small"
              label={enabledProvidersCount > 0 ? t('Sẵn sàng', 'Online') : t('Chờ cấu hình', 'Standby')}
              color={enabledProvidersCount > 0 ? 'success' : 'default'}
              variant="outlined"
              sx={{ fontWeight: 700, fontSize: '0.72rem' }}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            {t(
              'Cổng OpenAI & Anthropic tương thích — Đa tài khoản, Combo Fallback 3 tầng & Kho Free LLM.',
              'Unified OpenAI & Anthropic gateway — Multi-account rotation, 3-tier fallback combos & Free LLM catalog.',
            )}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap flexShrink={0}>
          <Button
            component={RouterLink}
            to="/admin/ai-hub/routing"
            size="small"
            variant="outlined"
            startIcon={<RoutingIcon fontSize="small" />}
            sx={{ borderRadius: '10px', fontWeight: 700 }}
          >
            {t('Định tuyến & Combos', 'Routing & Combos')}
          </Button>
          <Button
            component={RouterLink}
            to="/admin/ai-hub/gateway-keys"
            size="small"
            variant="contained"
            startIcon={<KeyIcon fontSize="small" />}
            sx={{ borderRadius: '10px', fontWeight: 700 }}
          >
            {t('Tạo Gateway Key', 'New Gateway Key')}
          </Button>
        </Stack>
      </Stack>

      {/* 4 KPI Cards */}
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
                    <Typography variant="h6" fontWeight={900} sx={{ mt: 0.4, color: isDark ? '#f8fafc' : '#0f172a' }}>
                      {card.value}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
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

      {/* Main Grid: Provider Matrix + Recent Requests (Left) & Quick Connect (Right) */}
      <Grid container spacing={2.5} alignItems="stretch">
        <Grid item xs={12} lg={7}>
          <Card variant="outlined" sx={{ ...cardSurfaceSx, height: '100%' }}>
            <CardContent sx={{ p: 2.25 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.75 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle1" fontWeight={800}>
                    {t('Ma trận Nhà cung cấp (Providers)', 'Provider Health Matrix')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t('Trạng thái model & tài khoản kết nối theo từng nền tảng.', 'Model capabilities and connected account pools per provider.')}
                  </Typography>
                </Box>
                <Button component={RouterLink} to="/admin/ai-hub/providers" size="small">
                  {t('Quản lý', 'Manage')}
                </Button>
              </Stack>

              {providerList.length === 0 ? (
                <AiHubEmptyState
                  message={t(
                    'Chưa cấu hình nhà cung cấp AI nào trong workspace này.',
                    'No AI providers are configured in this workspace.',
                  )}
                />
              ) : (
                <Grid container spacing={1.5}>
                  {providerList.slice(0, 6).map((p) => {
                    const models = extractModels(p.capabilities_json);
                    const pAccounts = accountList.filter((a) => a.provider_id === p.id);
                    const activePAccounts = pAccounts.filter((a) => a.enabled).length;
                    return (
                      <Grid item xs={12} sm={6} key={p.id}>
                        <Paper
                          variant="outlined"
                          sx={{
                            p: 1.5,
                            borderRadius: '12px',
                            bgcolor: isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(248, 250, 252, 0.8)',
                            height: '100%',
                          }}
                        >
                          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="subtitle2" fontWeight={800} noWrap>
                                {p.display_name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                                {p.key} · {activePAccounts}/{pAccounts.length} {t('acc', 'accs')}
                              </Typography>
                            </Box>
                            <AiHubStatusChip status={p.enabled ? 'ENABLED' : 'DISABLED'} />
                          </Stack>

                          {models.length > 0 && (
                            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                              {models.slice(0, 2).map((m) => (
                                <Chip key={m} label={m} size="small" variant="outlined" sx={{ fontSize: '0.68rem', height: 20 }} />
                              ))}
                              {models.length > 2 && (
                                <Chip label={`+${models.length - 2}`} size="small" sx={{ fontSize: '0.68rem', height: 20 }} />
                              )}
                            </Stack>
                          )}
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              )}

              <Divider sx={{ my: 2 }} />
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" fontWeight={800}>
                  {t('Yêu cầu gần đây', 'Recent Requests')}
                </Typography>
                <Button component={RouterLink} to="/admin/ai-hub/usage" size="small">
                  {t('Xem tất cả', 'View all')}
                </Button>
              </Stack>
              {usageList.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  {t('Chưa có lượt gọi Gateway nào được ghi nhận.', 'No Gateway requests recorded yet.')}
                </Typography>
              ) : (
                <Stack spacing={0.75}>
                  {usageList.slice(0, 4).map((ev) => (
                    <Stack
                      key={ev.id}
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      spacing={1}
                      sx={{
                        px: 1.25,
                        py: 0.75,
                        borderRadius: '10px',
                        bgcolor: isDark ? 'rgba(30, 41, 59, 0.35)' : 'rgba(241, 245, 249, 0.7)',
                      }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                        <AiHubStatusChip status={ev.status} />
                        <Typography variant="body2" fontWeight={700} noWrap sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>
                          {ev.model}
                        </Typography>
                      </Stack>
                      <Typography variant="caption" color="text.secondary" flexShrink={0}>
                        {(ev.input_tokens ?? 0) + (ev.output_tokens ?? 0)} tok · {ev.source}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Connect Panel */}
        <Grid item xs={12} lg={5}>
          <Card variant="outlined" sx={{ ...cardSurfaceSx, height: '100%' }}>
            <CardContent sx={{ p: 2.25, display: 'flex', flexDirection: 'column', height: '100%' }}>
              <Typography variant="subtitle1" fontWeight={800}>
                {t('Kết nối nhanh (OpenAI & Claude Code)', 'Quick Connect (OpenAI & Claude Code)')}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5 }}>
                {t(
                  'Hỗ trợ header `x-token-saver: rtk | caveman` để nén output tool và tiết kiệm token.',
                  'Supports `x-token-saver: rtk | caveman` header to compress long tool outputs.',
                )}
              </Typography>

              <Paper
                variant="outlined"
                sx={{
                  px: 1.5,
                  py: 1,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                  bgcolor: isDark ? 'rgba(2, 6, 23, 0.5)' : 'rgba(248, 250, 252, 0.9)',
                }}
              >
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }} noWrap>
                  {gatewayBaseUrl}
                </Typography>
                <Tooltip title={copiedKey === 'url' ? t('Đã chép', 'Copied') : t('Chép URL', 'Copy URL')}>
                  <IconButton size="small" onClick={() => void handleCopy('url', gatewayBaseUrl)} aria-label="Copy gateway URL">
                    {copiedKey === 'url' ? <CheckIcon fontSize="small" color="success" /> : <CopyIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>
              </Paper>

              <Tabs
                value={snippetTab}
                onChange={(_, v) => setSnippetTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{ mt: 1.5, minHeight: 36, '& .MuiTab-root': { minHeight: 36, py: 0.5, fontWeight: 700, fontSize: '0.74rem', minWidth: 68 } }}
              >
                <Tab value="curl" label="cURL" />
                <Tab value="js" label="OpenAI SDK" />
                <Tab value="ide" label="Cursor/Cline" />
                <Tab value="claude" label="Claude Code" />
              </Tabs>

              <Box
                sx={{
                  position: 'relative',
                  mt: 1,
                  flex: 1,
                  p: 1.5,
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(2, 6, 23, 0.72)' : '#0f172a',
                  color: '#e2e8f0',
                  fontFamily: 'monospace',
                  fontSize: '0.72rem',
                  lineHeight: 1.55,
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                <Tooltip title={copiedKey === 'snippet' ? t('Đã chép', 'Copied') : t('Chép mã', 'Copy snippet')}>
                  <IconButton
                    size="small"
                    onClick={() => void handleCopy('snippet', snippets[snippetTab])}
                    aria-label="Copy code snippet"
                    sx={{ position: 'absolute', top: 6, right: 6, color: '#94a3b8' }}
                  >
                    {copiedKey === 'snippet' ? <CheckIcon fontSize="small" color="success" /> : <CopyIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>
                {snippets[snippetTab]}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Quick Playground */}
      <Card variant="outlined" sx={cardSurfaceSx}>
        <CardContent sx={{ p: 2.25 }}>
          <Stack spacing={1.5}>
            <Box>
              <Typography variant="subtitle1" fontWeight={800}>
                {t('Thử nghiệm nhanh (Quick Playground)', 'Quick Playground')}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t(
                  'Gửi thử 1 prompt qua AI Gateway để kiểm tra định tuyến Model / Combo và thời gian phản hồi thực tế.',
                  'Test a prompt through AI Gateway to verify model/combo routing and live latency.',
                )}
              </Typography>
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                select
                size="small"
                label="Model hoặc Combo"
                value={selectedModel}
                onChange={(e) => setPgModel(e.target.value)}
                sx={{ minWidth: { xs: '100%', sm: 240 } }}
              >
                {modelChoices.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Token Saver"
                value={pgTokenSaver}
                onChange={(e) => setPgTokenSaver(e.target.value as 'off' | 'rtk' | 'caveman')}
                sx={{ minWidth: { xs: '100%', sm: 165 } }}
              >
                <MenuItem value="off">Off (Mặc định)</MenuItem>
                <MenuItem value="rtk">RTK (Nén tool log)</MenuItem>
                <MenuItem value="caveman">Caveman (Trả lời gọn)</MenuItem>
              </TextField>
              <TextField
                size="small"
                fullWidth
                label="Prompt thử nghiệm"
                value={pgPrompt}
                onChange={(e) => setPgPrompt(e.target.value)}
                placeholder="Xin chào, bạn đang chạy trên model nào?"
              />
              <Button
                variant="contained"
                startIcon={<PlayIcon />}
                disabled={pgLoading || !pgPrompt.trim()}
                onClick={() => void handlePlaygroundRun()}
                sx={{ flexShrink: 0, borderRadius: '10px', fontWeight: 700 }}
              >
                {pgLoading ? t('Đang chạy…', 'Running…') : t('Gửi thử', 'Send')}
              </Button>
            </Stack>

            {pgError && <Alert severity="error">{pgError}</Alert>}
            {pgResult && (
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '12px' }}>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                  <Chip size="small" color="primary" label={`Provider: ${pgResult.provider_key}`} />
                  <Chip size="small" variant="outlined" label={`Model: ${pgResult.resolved_model}`} />
                  <Chip size="small" variant="outlined" label={`${pgResult.latency_ms} ms`} />
                  <Chip size="small" variant="outlined" label={`${pgResult.input_tokens} in / ${pgResult.output_tokens} out`} />
                </Stack>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                  {pgResult.reply}
                </Typography>
              </Paper>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
