import { Box, Button, Card, CardContent, Chip, Stack, Typography, useTheme } from '@mui/material';
import {
  HomeOutlined as HomeIcon,
  RefreshOutlined as RefreshIcon,
  ExploreOutlined as CompassIcon,
  WarningAmberOutlined as WarningIcon,
} from '@mui/icons-material';
import { Link as RouterLink, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { useLanguage } from '@/lib/language-context';

interface ErrorStateProps {
  status: number;
  title: string;
  message: string;
  btnText?: string;
  onRetry?: () => void;
}

function ErrorState({ status, title, message, btnText, onRetry }: ErrorStateProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const is404 = status === 404;

  return (
    <Box
      data-testid="route-error-page"
      sx={{
        minHeight: '65vh',
        display: 'grid',
        placeItems: 'center',
        px: 2,
        py: 6,
      }}
    >
      <Card
        sx={{
          width: '100%',
          maxWidth: 580,
          borderRadius: '24px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
          p: { xs: 2.5, sm: 4 },
        }}
      >
        {/* Subtle accent glow at the top */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: 0,
            left: '25%',
            right: '25%',
            height: '3px',
            background: is404
              ? 'linear-gradient(90deg, transparent, #38bdf8, transparent)'
              : 'linear-gradient(90deg, transparent, #ef4444, transparent)',
          }}
        />

        <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, p: 0 }}>
          {/* Status Badge & Icon */}
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '20px',
              display: 'grid',
              placeItems: 'center',
              bgcolor: is404
                ? (isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(3, 105, 161, 0.1)')
                : (isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.08)'),
              color: is404 ? 'primary.main' : 'error.main',
              mb: 0.5,
              '& svg': { fontSize: 36 },
            }}
          >
            {is404 ? <CompassIcon /> : <WarningIcon />}
          </Box>

          <Chip
            size="small"
            label={`LỖI ${status} • ${is404 ? 'NOT FOUND' : 'SYSTEM ERROR'}`}
            sx={{
              fontWeight: 800,
              letterSpacing: '0.08em',
              fontSize: '0.72rem',
              bgcolor: is404
                ? (isDark ? 'rgba(56, 189, 248, 0.1)' : 'rgba(3, 105, 161, 0.08)')
                : (isDark ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.08)'),
              color: is404 ? 'primary.main' : 'error.main',
              border: `1px solid ${is404 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`,
            }}
          />

          <Typography
            variant="h2"
            component="h1"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.45rem', sm: '1.75rem' },
              letterSpacing: '-0.02em',
            }}
          >
            {title}
          </Typography>

          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              maxWidth: 440,
              lineHeight: 1.6,
              fontSize: '0.92rem',
            }}
          >
            {message}
          </Typography>

          {/* Action CTAs */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ mt: 1.5, width: { xs: '100%', sm: 'auto' } }}
          >
            <Button
              component={RouterLink}
              to="/"
              variant="contained"
              size="large"
              startIcon={<HomeIcon />}
              sx={{
                fontWeight: 800,
                borderRadius: '12px',
                px: 3,
                py: 1,
              }}
            >
              {btnText || 'Về trang chủ'}
            </Button>

            {onRetry ? (
              <Button
                variant="outlined"
                size="large"
                startIcon={<RefreshIcon />}
                onClick={onRetry}
                sx={{
                  fontWeight: 700,
                  borderRadius: '12px',
                  px: 2.5,
                }}
              >
                Thử lại
              </Button>
            ) : (
              <Button
                component={RouterLink}
                to="/games"
                variant="outlined"
                size="large"
                startIcon={<CompassIcon />}
                sx={{
                  fontWeight: 700,
                  borderRadius: '12px',
                  px: 2.5,
                }}
              >
                Khám phá trò chơi
              </Button>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}

export function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <ErrorState
      status={404}
      title={t('Không tìm thấy trang yêu cầu', 'Page not found')}
      message={t(
        'Đường dẫn bạn truy cập có thể đã được chuyển dời, đổi tên hoặc tạm thời chưa khả dụng trong phiên bản này.',
        'The page you requested may have been moved, renamed, or is temporarily unavailable in this version.'
      )}
      btnText={t('Trở về trang chủ', 'Back to home')}
    />
  );
}

export function RouteErrorPage() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const isNotFound = status === 404;

  let lang: 'vi' | 'en' = 'vi';
  try {
    const saved = localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang');
    if (saved === 'vi' || saved === 'en') lang = saved;
  } catch {
    // fallback
  }

  const isVi = lang === 'vi';

  return (
    <ErrorState
      status={status}
      title={
        isNotFound
          ? (isVi ? 'Không tìm thấy trang yêu cầu' : 'Page not found')
          : (isVi ? 'Hệ thống phát sinh sự cố bất ngờ' : 'Something went wrong')
      }
      message={
        isNotFound
          ? (isVi
            ? 'Đường dẫn bạn truy cập có thể đã được chuyển dời, đổi tên hoặc tạm thời chưa khả dụng.'
            : 'The page you requested does not exist or may have moved.')
          : (isVi
            ? 'Ứng dụng đã ghi nhận lỗi cục bộ và đã cách ly phiên làm việc để bảo toàn dữ liệu của bạn.'
            : 'The application encountered an unexpected error. Your session data remains safe.')
      }
      btnText={isVi ? 'Trở về trang chủ' : 'Back to home'}
      onRetry={!isNotFound ? () => window.location.reload() : undefined}
    />
  );
}
