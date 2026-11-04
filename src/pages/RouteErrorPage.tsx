import { Box, Button, Card, CardContent, Typography } from '@mui/material';
import { Link as RouterLink, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { useLanguage } from '@/lib/language-context';

interface ErrorStateProps {
  status: number;
  title: string;
  message: string;
  btnText?: string;
}

function ErrorState({ status, title, message, btnText }: ErrorStateProps) {
  return (
    <Box
      data-testid="route-error-page"
      sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', p: 3 }}
    >
      <Card sx={{ width: '100%', maxWidth: 560 }}>
        <CardContent sx={{ display: 'grid', gap: 2, p: 4, textAlign: 'center' }}>
          <Typography variant="overline" color="text.secondary">
            Error {status}
          </Typography>
          <Typography variant="h4" component="h1">
            {title}
          </Typography>
          <Typography color="text.secondary">
            {message}
          </Typography>
          <Box>
            <Button component={RouterLink} to="/" variant="contained">
              {btnText || 'Back to home'}
            </Button>
          </Box>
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
      title={t('Không tìm thấy trang', 'Page not found')}
      message={t('Trang bạn yêu cầu không tồn tại hoặc đã được di chuyển.', 'The page you requested does not exist or may have moved.')}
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
          ? (isVi ? 'Không tìm thấy trang' : 'Page not found')
          : (isVi ? 'Đã xảy ra sự cố' : 'Something went wrong')
      }
      message={
        isNotFound
          ? (isVi ? 'Trang bạn yêu cầu không tồn tại hoặc đã được di chuyển.' : 'The page you requested does not exist or may have moved.')
          : (isVi ? 'Hệ thống không thể tải trang này. Vui lòng quay về trang chủ và thử lại.' : 'The application could not load this page. Please return home and try again.')
      }
      btnText={isVi ? 'Trở về trang chủ' : 'Back to home'}
    />
  );
}
