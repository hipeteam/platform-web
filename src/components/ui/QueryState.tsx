import { Alert, Box, Button, CircularProgress, Skeleton, Stack, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';

export interface QueryLoadingStateProps {
  message?: string;
  variant?: 'spinner' | 'skeleton';
}

export function QueryLoadingState({
  message,
  variant = 'spinner',
}: QueryLoadingStateProps) {
  const { tr } = useLanguage();
  const resolvedMessage = message ?? tr('ui.loadingDefault');

  if (variant === 'skeleton') {
    return (
      <Stack
        spacing={1.25}
        sx={{ py: 3, px: 2 }}
        role="status"
        aria-live="polite"
        aria-label={resolvedMessage}
      >
        <Skeleton variant="rounded" height={28} width="45%" aria-hidden="true" />
        <Skeleton variant="rounded" height={56} aria-hidden="true" />
        <Skeleton variant="rounded" height={56} aria-hidden="true" />
      </Stack>
    );
  }

  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      spacing={1.5}
      sx={{ py: 5, px: 2 }}
      role="status"
      aria-live="polite"
    >
      <CircularProgress size={28} aria-label={resolvedMessage} />
      <Typography variant="body2" color="text.secondary">
        {resolvedMessage}
      </Typography>
    </Stack>
  );
}

export interface QueryEmptyStateProps {
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function QueryEmptyState({
  message,
  actionLabel,
  onAction,
}: QueryEmptyStateProps) {
  const { tr } = useLanguage();
  const resolvedMessage = message ?? tr('ui.emptyDefault');

  return (
    <Box
      sx={{
        py: 5,
        px: 3,
        textAlign: 'center',
        borderRadius: 1.5,
        border: '1px dashed',
        borderColor: 'divider',
      }}
    >
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: actionLabel && onAction ? 2 : 0 }}
      >
        {resolvedMessage}
      </Typography>
      {actionLabel && onAction && (
        <Button size="small" variant="contained" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Box>
  );
}

export interface QueryErrorStateProps {
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function QueryErrorState({
  message,
  onRetry,
  retryLabel,
}: QueryErrorStateProps) {
  const { tr } = useLanguage();
  const resolvedMessage = message ?? tr('ui.errorDefault');
  const resolvedRetry = retryLabel ?? tr('common.retry');

  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            {resolvedRetry}
          </Button>
        ) : undefined
      }
    >
      {resolvedMessage}
    </Alert>
  );
}

export interface QueryUnauthorizedStateProps {
  message?: string;
}

export function QueryUnauthorizedState({ message }: QueryUnauthorizedStateProps) {
  const { tr } = useLanguage();
  const resolvedMessage = message ?? tr('ui.unauthorizedDefault');

  return <Alert severity="warning">{resolvedMessage}</Alert>;
}

export type QueryStateStatus = 'loading' | 'empty' | 'error' | 'unauthorized';

export interface QueryStateProps {
  status: QueryStateStatus;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  onRetry?: () => void;
  retryLabel?: string;
  loadingVariant?: 'spinner' | 'skeleton';
}

export function QueryState({
  status,
  message,
  actionLabel,
  onAction,
  onRetry,
  retryLabel,
  loadingVariant = 'spinner',
}: QueryStateProps) {
  switch (status) {
    case 'loading':
      return <QueryLoadingState message={message} variant={loadingVariant} />;
    case 'empty':
      return (
        <QueryEmptyState
          message={message}
          actionLabel={actionLabel}
          onAction={onAction}
        />
      );
    case 'error':
      return (
        <QueryErrorState
          message={message}
          onRetry={onRetry}
          retryLabel={retryLabel}
        />
      );
    case 'unauthorized':
      return <QueryUnauthorizedState message={message} />;
  }
}
