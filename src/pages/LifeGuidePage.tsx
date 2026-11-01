import { Box, Button, Typography, useTheme } from '@mui/material';
import { OpenInNew as OpenInNewIcon } from '@mui/icons-material';

export function LifeGuidePage() {
  const theme = useTheme();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', minWidth: 0 }}>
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
          <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
            Cẩm nang sống đáng giá
          </Typography>
          <Typography variant="body2" color="text.secondary">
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
          sx={{ borderRadius: '8px', textTransform: 'none' }}
        >
          Mở tab riêng toàn màn hình
        </Button>
      </Box>

      {/* Frame Container */}
      <Box
        sx={{
          flex: 1,
          borderRadius: '12px',
          overflow: 'hidden',
          border: `1px solid ${theme.palette.divider}`,
          boxShadow: theme.palette.mode === 'light' ? '0 1px 3px rgba(0,0,0,0.05)' : 'none',
          bgcolor: theme.palette.background.paper,
        }}
      >
        <iframe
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
