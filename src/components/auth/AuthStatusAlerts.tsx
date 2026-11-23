import React from 'react';
import { Alert, CircularProgress } from '@mui/material';
import { AUTH_LOGIN_ERROR_ID } from './authMascotUtils';

export interface AuthStatusAlertsProps {
  lang: 'vi' | 'en';
  isDark: boolean;
  prefersReducedMotion: boolean;
  showWakeupNotice: boolean;
  successMsg: string | null;
  errorMsg: string | null;
  warningMsg: string | null;
}

const ALERT_BASE_SX = {
  mb: 2,
  borderRadius: '12px',
  fontSize: '0.82rem',
  '& .MuiAlert-message': { minWidth: 0, wordBreak: 'break-word', overflowWrap: 'anywhere' },
} as const;

export const AuthStatusAlerts: React.FC<AuthStatusAlertsProps> = ({
  lang,
  isDark,
  prefersReducedMotion,
  showWakeupNotice,
  successMsg,
  errorMsg,
  warningMsg,
}) => (
  <>
    {showWakeupNotice && (
      <Alert
        severity="info"
        role="status"
        aria-live="polite"
        icon={prefersReducedMotion ? undefined : <CircularProgress size={16} color="inherit" />}
        sx={{
          ...ALERT_BASE_SX,
          alignItems: 'center',
          bgcolor: isDark ? 'rgba(14, 116, 144, 0.22)' : 'rgba(224, 242, 254, 0.9)',
          border: isDark ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(2, 132, 199, 0.28)',
          color: isDark ? '#bae6fd' : '#0c4a6e',
          '& .MuiAlert-icon': { color: isDark ? '#38bdf8' : '#0284c7' },
        }}
      >
        {lang === 'vi'
          ? 'Máy chủ đang khởi động lại sau thời gian nghỉ, vui lòng đợi vài giây...'
          : 'The server is waking up after being idle, please wait a few seconds...'}
      </Alert>
    )}

    {successMsg && (
      <Alert
        severity="success"
        sx={{
          ...ALERT_BASE_SX,
          bgcolor: isDark ? 'rgba(6, 78, 59, 0.25)' : 'rgba(236, 253, 245, 0.95)',
          border: isDark ? '1px solid rgba(52, 211, 153, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
          color: isDark ? '#d1fae5' : '#065f46',
        }}
      >
        {successMsg}
      </Alert>
    )}

    {errorMsg && (
      <Alert
        id={AUTH_LOGIN_ERROR_ID}
        severity="error"
        sx={{
          ...ALERT_BASE_SX,
          bgcolor: isDark ? 'rgba(127, 29, 29, 0.2)' : 'rgba(254, 242, 242, 0.95)',
          border: isDark ? '1px solid rgba(248, 113, 113, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
          '& .MuiAlert-message': {
            ...ALERT_BASE_SX['& .MuiAlert-message'],
            color: isDark ? '#fecaca' : '#7f1d1d',
            fontWeight: 600,
          },
        }}
      >
        {errorMsg}
      </Alert>
    )}

    {warningMsg && (
      <Alert
        severity="warning"
        role="status"
        sx={{
          ...ALERT_BASE_SX,
          bgcolor: isDark ? 'rgba(120, 53, 15, 0.25)' : 'rgba(254, 243, 199, 0.9)',
          border: isDark ? '1px solid rgba(251, 191, 36, 0.35)' : '1px solid rgba(217, 119, 6, 0.3)',
          color: isDark ? '#fde68a' : '#78350f',
        }}
      >
        {warningMsg}
      </Alert>
    )}
  </>
);
