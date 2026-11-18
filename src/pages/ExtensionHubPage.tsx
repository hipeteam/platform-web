import { Box, Button, Card, CardContent, Chip, Grid, Typography, useTheme } from '@mui/material';
import {
  OpenInNew as OpenInNewIcon,
  ArrowForward as ArrowForwardIcon,
  HubOutlined as HubIcon,
  AccountTreeOutlined as AgentFlowIcon,
  FavoriteBorderOutlined as LoveLabIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchLatest } from '@/services/api';
import { extensionCatalog } from '@/data/extension-catalog';
import { useLanguage } from '@/lib/language-context';
import { useAuth } from '@/lib/auth-context';
import { useAiHubAuth } from '@/features/ai-hub/auth-context';

export function ExtensionHubPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';
  const { user } = useAuth();
  const { isAdmin: isAiHubAdmin } = useAiHubAuth();
  const isAdminUser = Boolean(isAiHubAdmin || (user && (user.role === 'admin' || user.role === 'owner')));

  const { data: b2rLatest } = useQuery({
    queryKey: ['versions', 'latest', 'backlog2redmine'],
    queryFn: () => fetchLatest('backlog2redmine'),
  });

  const { data: tableSnapLatest } = useQuery({
    queryKey: ['versions', 'latest', 'table-schema'],
    queryFn: () => fetchLatest('table-schema'),
  });

  return (
    <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: { xs: 3, md: 4 } }}>
      {/* Compact Header - Minimal height so extension cards are immediately visible */}
      <Box sx={{ mb: { xs: 2, md: 2.5 } }}>
        <Typography
          variant="h1"
          component="h1"
          sx={{
            fontWeight: 800,
            mb: 0.5,
            fontSize: { xs: '1.6rem', sm: '1.9rem', md: '2.1rem' },
            letterSpacing: '-0.02em',
            background: isDark
              ? 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 60%, #94a3b8 100%)'
              : 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #3e5ba3 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {t('Kho tiện ích phát triển', 'Developer Extension Hub')}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: isDark ? 'rgba(255, 255, 255, 0.72)' : theme.palette.text.secondary,
            lineHeight: 1.5,
          }}
        >
          {t(
            'Quản lý phiên bản phát hành, tra cứu changelog và cập nhật các tiện ích trình duyệt dễ dàng.',
            'Manage releases, inspect changelogs, test capture workflows, and keep browser extensions up to date.'
          )}
        </Typography>
      </Box>

      <Grid container spacing={3.5}>
        {/* TableSnap Product Card */}
        {extensionCatalog.map((product) => (
          <Grid item xs={12} md={6} key={product.slug}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: '20px',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
                bgcolor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                boxShadow: isDark
                  ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
                  : '0 8px 25px -4px rgba(148, 163, 184, 0.15)',
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  boxShadow: isDark
                    ? '0 16px 36px -6px rgba(13, 148, 136, 0.2)'
                    : '0 14px 32px -4px rgba(13, 148, 136, 0.15)',
                  borderColor: isDark ? 'rgba(45, 212, 191, 0.4)' : '#0d9488',
                },
              }}
            >
              <CardContent sx={{ p: { xs: 3, sm: 3.5 }, display: 'flex', flexDirection: 'column', flex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Chip
                    label={`v${tableSnapLatest?.version_number || '1.0.1'} • ${t('Đang chạy', 'Live')}`}
                    size="small"
                    color="secondary"
                    sx={{
                      fontWeight: 700,
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      px: 0.5,
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      color: isDark ? 'rgba(255, 255, 255, 0.65)' : theme.palette.text.secondary,
                      fontWeight: 600,
                      letterSpacing: '0.02em',
                    }}
                  >
                    {t('Tiện ích Chrome & Phòng thử nghiệm', 'Chrome Extension & Studio')}
                  </Typography>
                </Box>

                <Typography
                  variant="h4"
                  component="h2"
                  sx={{
                    fontWeight: 800,
                    mb: 1,
                    color: isDark ? '#ffffff' : theme.palette.text.primary,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {product.name}
                </Typography>
                <Typography
                  variant="subtitle1"
                  sx={{
                    color: isDark ? '#5eead4' : '#0d9488',
                    fontWeight: 600,
                    mb: 1.5,
                  }}
                >
                  {isVi ? 'Trích xuất bảng HTML từ trang web sang CSV & Markdown tức thì.' : product.tagline}
                </Typography>
                <Typography
                  sx={{
                    mb: 3,
                    flex: 1,
                    lineHeight: 1.6,
                    color: isDark ? 'rgba(255, 255, 255, 0.72)' : theme.palette.text.secondary,
                  }}
                >
                  {isVi
                    ? 'Chụp và trích xuất mọi cấu trúc bảng phức tạp (rowspan, colspan, định dạng số, mã SKU) mà không bao giờ gửi dữ liệu của bạn ra bên ngoài.'
                    : product.description}
                </Typography>

                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', pt: 1 }}>
                  <Button
                    component={RouterLink}
                    to="/tablesnap"
                    variant="contained"
                    color="secondary"
                    endIcon={<ArrowForwardIcon />}
                    sx={{
                      borderRadius: '10px',
                      fontWeight: 700,
                      px: 2.2,
                      py: 1,
                      boxShadow: '0 4px 14px rgba(13, 148, 136, 0.3)',
                    }}
                  >
                    {t('Quản lý phiên bản', 'Manage Releases')}
                  </Button>
                  <Button
                    href="https://chromewebstore.google.com/detail/table-snap/agjgppcegocmhdhdfpkpaabpgipeifhb"
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    color="secondary"
                    endIcon={<OpenInNewIcon />}
                    sx={{
                      borderRadius: '10px',
                      fontWeight: 600,
                      px: 2,
                      py: 1,
                    }}
                  >
                    {t('Cửa hàng Chrome', 'Chrome Store')}
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/table-schema#test-cases"
                    variant="outlined"
                    sx={{
                      borderRadius: '10px',
                      px: 2,
                      py: 1,
                      color: isDark ? '#ffffff' : theme.palette.text.primary,
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(203, 213, 225, 0.8)',
                    }}
                  >
                    {t('Kịch bản thử nghiệm', 'Test Scenarios')}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {/* Backlog2Redmine Product Card */}
        <Grid item xs={12} md={6}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '20px',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
              bgcolor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: isDark
                ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
                : '0 8px 25px -4px rgba(148, 163, 184, 0.15)',
              transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              '&:hover': {
                transform: 'translateY(-3px)',
                boxShadow: isDark
                  ? '0 16px 36px -6px rgba(59, 130, 246, 0.25)'
                  : '0 14px 32px -4px rgba(62, 91, 163, 0.2)',
                borderColor: isDark ? 'rgba(96, 165, 250, 0.4)' : '#3e5ba3',
              },
            }}
          >
            <CardContent sx={{ p: { xs: 3, sm: 3.5 }, display: 'flex', flexDirection: 'column', flex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Chip
                  label={`v${b2rLatest?.version_number || '1.8.26'} • ${t('Ổn định', 'Stable')}`}
                  size="small"
                  color="primary"
                  sx={{
                    fontWeight: 700,
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    px: 0.5,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    color: isDark ? 'rgba(255, 255, 255, 0.65)' : theme.palette.text.secondary,
                    fontWeight: 600,
                    letterSpacing: '0.02em',
                  }}
                >
                  {t('Tiện ích Chrome', 'Chrome Extension')}
                </Typography>
              </Box>

              <Typography
                variant="h4"
                component="h2"
                sx={{
                  fontWeight: 800,
                  mb: 1,
                  color: isDark ? '#ffffff' : theme.palette.text.primary,
                  letterSpacing: '-0.02em',
                }}
              >
                Backlog2Redmine
              </Typography>
              <Typography
                variant="subtitle1"
                sx={{
                  color: isDark ? '#93c5fd' : '#3e5ba3',
                  fontWeight: 600,
                  mb: 1.5,
                }}
              >
                {t(
                  'Cầu nối đồng bộ dữ liệu hai chiều & dịch AI tự động giữa Backlog và Redmine.',
                  'Bi-directional sync and AI translation bridge between Backlog and Redmine.'
                )}
              </Typography>
              <Typography
                sx={{
                  mb: 3,
                  flex: 1,
                  lineHeight: 1.6,
                  color: isDark ? 'rgba(255, 255, 255, 0.72)' : theme.palette.text.secondary,
                }}
              >
                {t(
                  'Dịch bình luận, chuyển giao issue, đồng bộ giờ làm việc (spent time) và tệp đính kèm với mã hóa an toàn và cơ chế dự phòng AI thông minh.',
                  'Translate comments, migrate issues, sync spent time, and manage attachments with encrypted API keys and multi-tier AI fallback.'
                )}
              </Typography>

              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', pt: 1 }}>
                <Button
                  component={RouterLink}
                  to="/backlog2redmine"
                  variant="contained"
                  color="primary"
                  endIcon={<ArrowForwardIcon />}
                  sx={{
                    borderRadius: '10px',
                    fontWeight: 700,
                    px: 2.2,
                    py: 1,
                    boxShadow: '0 4px 14px rgba(59, 130, 246, 0.3)',
                  }}
                >
                  {t('Quản lý phiên bản', 'Manage Releases')}
                </Button>
                <Button
                  href="https://chromewebstore.google.com/detail/b2r/bgcejcknjhodacodpmcgaahfhhcfkbem"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="outlined"
                  endIcon={<OpenInNewIcon />}
                  sx={{
                    borderRadius: '10px',
                    px: 2,
                    py: 1,
                    color: isDark ? '#ffffff' : theme.palette.text.primary,
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(203, 213, 225, 0.8)',
                  }}
                >
                  {t('Cửa hàng Chrome', 'Chrome Store')}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {isAdminUser && (
        <Box sx={{ mt: { xs: 4, md: 5 } }}>
          <Typography
            variant="h2"
            component="h2"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.25rem', md: '1.45rem' },
              mb: 0.5,
              letterSpacing: '-0.015em',
            }}
          >
            {t('Không gian làm việc & Quản trị', 'Workspaces & Admin')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            {t(
              'Mở từng dashboard chuyên biệt với giao diện tập trung, không lồng thanh điều hướng.',
              'Open each focused workspace dashboard with a clean single-navigation layout.'
            )}
          </Typography>

          <Grid container spacing={3}>
            {[
              {
                key: 'ai-hub',
                title: 'AI Gateway',
                badge: t('LLM Router & Quota', 'LLM Router & Quota'),
                desc: t(
                  'Định tuyến đa nhà cung cấp, Combo Fallback 3 tầng, Kho Free LLM, Gateway Keys và Quota.',
                  'Multi-provider LLM router, 3-tier fallback combos, Free LLM catalog, gateway keys, and quotas.'
                ),
                to: '/admin/ai-hub',
                icon: <HubIcon sx={{ color: 'primary.main' }} />,
                cta: t('Mở AI Gateway', 'Open AI Gateway'),
              },
              {
                key: 'agentflow',
                title: 'AgentFlow Orchestrator',
                badge: t('Automation', 'Automation'),
                desc: t(
                  'Điều phối Agents, Workflows, Runs, Approvals, MCP Servers và Skills.',
                  'Orchestrate agents, workflows, runs, approvals, MCP servers, and skills.'
                ),
                to: '/admin/agentflow',
                icon: <AgentFlowIcon sx={{ color: 'secondary.main' }} />,
                cta: t('Mở AgentFlow', 'Open AgentFlow'),
              },
              {
                key: 'love-lab',
                title: 'Love Lab Studio',
                badge: t('Studio', 'Studio'),
                desc: t(
                  'Soạn thảo và chia sẻ các trang trải nghiệm tương tác cá nhân hóa.',
                  'Author and publish personalized interactive experience pages.'
                ),
                to: '/love-lab',
                icon: <LoveLabIcon sx={{ color: 'error.main' }} />,
                cta: t('Mở Love Lab', 'Open Love Lab'),
              },
            ].map((ws) => (
              <Grid item xs={12} md={4} key={ws.key}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '20px',
                    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
                    bgcolor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                    '&:hover': { transform: 'translateY(-3px)' },
                  }}
                >
                  <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {ws.icon}
                        <Typography variant="h6" fontWeight={800}>
                          {ws.title}
                        </Typography>
                      </Box>
                      <Chip label={ws.badge} size="small" variant="outlined" sx={{ fontWeight: 700 }} />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, flex: 1, lineHeight: 1.6 }}>
                      {ws.desc}
                    </Typography>
                    <Button
                      component={RouterLink}
                      to={ws.to}
                      variant="contained"
                      endIcon={<ArrowForwardIcon />}
                      sx={{ borderRadius: '10px', fontWeight: 700, alignSelf: 'flex-start' }}
                    >
                      {ws.cta}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Box>
  );
}
