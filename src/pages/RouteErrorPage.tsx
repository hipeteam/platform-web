import { Box, Button, Card, CardContent, Typography } from '@mui/material';
import { Link as RouterLink, isRouteErrorResponse, useRouteError } from 'react-router-dom';

interface ErrorStateProps {
  status: number;
  title: string;
  message: string;
}

function ErrorState({ status, title, message }: ErrorStateProps) {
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
              Back to home
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export function NotFoundPage() {
  return (
    <ErrorState
      status={404}
      title="Page not found"
      message="The page you requested does not exist or may have moved."
    />
  );
}

export function RouteErrorPage() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const isNotFound = status === 404;

  return (
    <ErrorState
      status={status}
      title={isNotFound ? 'Page not found' : 'Something went wrong'}
      message={isNotFound
        ? 'The page you requested does not exist or may have moved.'
        : 'The application could not load this page. Please return home and try again.'}
    />
  );
}
