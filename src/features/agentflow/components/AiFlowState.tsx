import {
  QueryEmptyState,
  QueryErrorState,
  QueryLoadingState,
  QueryUnauthorizedState,
} from '@/components/ui';

export function AiFlowLoadingState({ message }: { message?: string } = {}) {
  return <QueryLoadingState message={message} />;
}

export function AiFlowEmptyState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <QueryEmptyState
      message={message}
      actionLabel={actionLabel}
      onAction={onAction}
    />
  );
}

export function AiFlowErrorState({
  message,
  onRetry,
  retryLabel,
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <QueryErrorState
      message={message}
      onRetry={onRetry}
      retryLabel={retryLabel}
    />
  );
}

export function AiFlowUnauthorizedState({ message }: { message?: string } = {}) {
  return <QueryUnauthorizedState message={message} />;
}
