import { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';

const LoveLabDashboard = lazy(() =>
  import('@/features/love-lab/LoveLabDashboard').then((m) => ({
    default: m.LoveLabDashboard,
  }))
);

/**
 * Guard cho Love Lab: chặn role 'member' (không có quyền), các role khác
 * (kể cả chưa đăng nhập) thấy lock screen password của Love Lab.
 * Logic member-block đã có song song trong LoveLabDashboard; giữ ở đây để
 * tránh render component trước khi redirect.
 */
export function ProtectedLoveLabRoute() {
  const { user, status } = useAuth();
  if (status !== 'loading' && user && !user.isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <LoveLabDashboard />;
}
