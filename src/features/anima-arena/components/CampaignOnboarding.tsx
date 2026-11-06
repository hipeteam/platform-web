import { Box, Button, Typography } from '@mui/material';

export function CampaignOnboarding({
  onContinue,
  onSkip,
}: {
  onContinue: () => void;
  onSkip: () => void;
}) {
  return (
    <Box
      role="dialog"
      aria-labelledby="campaign-onboarding-title"
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'rgba(8, 12, 22, 0.72)',
        p: 2,
      }}
    >
      <Box
        sx={{
          maxWidth: 420,
          width: '100%',
          p: 2,
          borderRadius: 2.5,
          bgcolor: 'rgba(15, 23, 42, 0.96)',
          border: '1px solid rgba(56,189,248,0.35)',
        }}
      >
        <Typography id="campaign-onboarding-title" variant="h6" fontWeight={900} sx={{ color: '#f8fafc', mb: 1.5 }}>
          Ải 1
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button onClick={onSkip} sx={{ textTransform: 'none', fontWeight: 700, color: '#94a3b8' }}>
            Bỏ qua
          </Button>
          <Button variant="contained" onClick={onContinue} sx={{ textTransform: 'none', fontWeight: 800 }}>
            Đến ải 1
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
