import { useEffect, useRef } from 'react';
import { Box, Button, Typography, useTheme } from '@mui/material';
import { OpenInNew as OpenInNewIcon } from '@mui/icons-material';

export function LifeGuidePage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Synchronize theme state to iframe whenever theme.palette.mode changes
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !iframe.contentWindow) return;

    const syncTheme = () => {
      iframe.contentWindow?.postMessage(
        {
          type: 'DEVNEXUS_THEME_CHANGE',
          theme: isDark ? 'dark' : 'light',
        },
        '*'
      );
    };

    // Send immediately
    syncTheme();

    // Also send when iframe finishes loading
    iframe.addEventListener('load', syncTheme);
    return () => {
      iframe.removeEventListener('load', syncTheme);
    };
  }, [isDark]);

  // Listen if iframe announces it is ready
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'LIFE_GUIDE_READY') {
        iframeRef.current?.contentWindow?.postMessage(
          {
            type: 'DEVNEXUS_THEME_CHANGE',
            theme: isDark ? 'dark' : 'light',
          },
          '*'
        );
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isDark]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: { xs: 'calc(100vh - 165px)', md: 'calc(100vh - 110px)' }, minWidth: 0 }}>
      {/* Header Bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box>
          <Typography
            variant="h5"
            component="h1"
            sx={{
              fontWeight: 700,
              color: isDark ? '#ffffff' : theme.palette.text.primary,
              letterSpacing: '-0.01em',
            }}
          >
            Cẩm nang sống đáng giá
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: isDark ? 'rgba(255, 255, 255, 0.72)' : theme.palette.text.secondary,
              fontSize: '0.875rem',
              mt: 0.3,
            }}
          >
            Bản tiếng Việt offline: Tra cứu lời khuyên thực chứng về sức khỏe, pháp luật, tài chính và đời sống
          </Typography>
        </Box>

        <Button
          variant="outlined"
          size="small"
          startIcon={<OpenInNewIcon />}
          href="/life-guide.html"
          target="_blank"
          rel="noopener noreferrer"
          sx={{
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 600,
            color: isDark ? '#93c5fd' : theme.palette.primary.main,
            borderColor: isDark ? 'rgba(147, 197, 253, 0.4)' : 'rgba(62, 91, 163, 0.3)',
            bgcolor: isDark ? 'rgba(15, 23, 42, 0.4)' : 'transparent',
            backdropFilter: 'blur(8px)',
            '&:hover': {
              borderColor: isDark ? '#93c5fd' : theme.palette.primary.main,
              bgcolor: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(62, 91, 163, 0.05)',
            },
          }}
        >
          Mở tab riêng toàn màn hình
        </Button>
      </Box>

      {/* Frame Container */}
      <Box
        sx={{
          flex: 1,
          borderRadius: '16px',
          overflow: 'hidden',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : theme.palette.divider}`,
          boxShadow: isDark
            ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
            : '0 4px 20px -2px rgba(148, 163, 184, 0.15)',
          bgcolor: isDark ? '#1b1b1f' : theme.palette.background.paper,
        }}
      >
        <iframe
          ref={iframeRef}
          src="/life-guide.html"
          title="Cẩm nang sống đáng giá"
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block',
          }}
        />
      </Box>
    </Box>
  );
}
