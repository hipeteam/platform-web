import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProviderWrapper } from '@/lib/language-context';
import {
  ConfirmDialog,
  PageHeader,
  QueryState,
  ResponsiveDialog,
} from '../index';
import { PageHeader as AdminPageHeader } from '@/features/admin/components/PageHeader';
import { QueryState as AdminQueryState } from '@/features/admin/components/QueryState';
import {
  AiFlowEmptyState,
  AiFlowErrorState,
  AiFlowLoadingState,
  AiFlowUnauthorizedState,
} from '@/features/agentflow/components/AiFlowState';

function createStorageStub(initialLang: 'vi' | 'en' = 'vi') {
  const store = new Map<string, string>([['daylight-lang', initialLang]]);
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
}

function renderUi(node: React.ReactElement, lang: 'vi' | 'en' = 'vi') {
  vi.stubGlobal('localStorage', createStorageStub(lang));
  const theme = createTheme({ palette: { mode: 'dark' } });
  return renderToStaticMarkup(
    <ThemeProvider theme={theme}>
      <LanguageProviderWrapper>{node}</LanguageProviderWrapper>
    </ThemeProvider>
  );
}

describe('Shared UI Primitives (src/components/ui)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorageStub('vi'));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('PageHeader', () => {
    it('renders title, description/subtitle, eyebrow, and actions', () => {
      const html = renderUi(
        <PageHeader
          eyebrow="WORKSPACE"
          title="Providers"
          subtitle="Manage upstream AI providers"
          actions={<Button variant="contained">Add Provider</Button>}
        />
      );
      expect(html).toContain('<h1');
      expect(html).toContain('WORKSPACE');
      expect(html).toContain('Providers');
      expect(html).toContain('Manage upstream AI providers');
      expect(html).toContain('Add Provider');
    });
  });

  describe('QueryState', () => {
    it('renders loading spinner and skeleton variants with accessible labels in vi and en', () => {
      const viSpinner = renderUi(<QueryState status="loading" />, 'vi');
      expect(viSpinner).toContain('role="status"');
      expect(viSpinner).toContain('aria-label="Đang tải…"');

      const enSkeleton = renderUi(
        <QueryState status="loading" loadingVariant="skeleton" />,
        'en'
      );
      expect(enSkeleton).toContain('role="status"');
      expect(enSkeleton).toContain('aria-label="Loading…"');
      expect(enSkeleton).toContain('MuiSkeleton-root');
    });

    it('renders empty state with optional action button', () => {
      const html = renderUi(
        <QueryState
          status="empty"
          message="Chưa có key nào"
          actionLabel="Tạo key"
          onAction={() => undefined}
        />
      );
      expect(html).toContain('Chưa có key nào');
      expect(html).toContain('Tạo key');
    });

    it('renders error state with retry button when onRetry is provided', () => {
      const withRetry = renderUi(
        <QueryState
          status="error"
          message="Network error"
          onRetry={() => undefined}
        />,
        'en'
      );
      expect(withRetry).toContain('Network error');
      expect(withRetry).toContain('Retry');

      const withoutRetry = renderUi(
        <QueryState status="error" message="Fatal error" />,
        'en'
      );
      expect(withoutRetry).toContain('Fatal error');
      expect(withoutRetry).not.toContain('Retry');
    });

    it('renders unauthorized state in vi and en', () => {
      const viHtml = renderUi(<QueryState status="unauthorized" />, 'vi');
      expect(viHtml).toContain('Bạn không có quyền truy cập mục này.');

      const enHtml = renderUi(<QueryState status="unauthorized" />, 'en');
      expect(enHtml).toContain('You do not have permission to access this section.');
    });
  });

  describe('ConfirmDialog', () => {
    it('renders title, description, confirm/cancel labels, and disables confirm when requireConfirmText is unmet', () => {
      const html = renderUi(
        <ConfirmDialog
          open
          disablePortal
          title="Xóa provider?"
          description="Thao tác này không thể hoàn tác."
          destructive
          requireConfirmText="DELETE"
          onConfirm={() => undefined}
          onClose={() => undefined}
        />
      );
      expect(html).toContain('Xóa provider?');
      expect(html).toContain('Thao tác này không thể hoàn tác.');
      expect(html).toContain('Hủy');
      expect(html).toContain('Xác nhận');
      expect(html).toContain('disabled=""');
    });
  });

  describe('ResponsiveDialog', () => {
    it('renders title, accessible close button, children, and actions', () => {
      const html = renderUi(
        <ResponsiveDialog
          open
          disablePortal
          title="Settings"
          onClose={() => undefined}
          actions={<Button>Save</Button>}
        >
          <div>Dialog body content</div>
        </ResponsiveDialog>,
        'en'
      );
      expect(html).toContain('Settings');
      expect(html).toContain('aria-label="Close dialog"');
      expect(html).toContain('Dialog body content');
      expect(html).toContain('Save');
    });
  });

  describe('Backward compatibility & AgentFlow delegation', () => {
    it('re-exports QueryState in admin and delegates AiFlowState variants to shared QueryState', () => {
      expect(AdminQueryState).toBe(QueryState);
      expect(AdminPageHeader).toBe(PageHeader);

      expect(renderUi(<AiFlowLoadingState />)).toContain('role="status"');
      expect(renderUi(<AiFlowEmptyState message="No runs" />)).toContain('No runs');
      expect(renderUi(<AiFlowErrorState message="Run failed" />)).toContain('Run failed');
      expect(renderUi(<AiFlowUnauthorizedState />)).toContain('Bạn không có quyền truy cập');
    });
  });
});
