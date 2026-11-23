import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { AuthModal } from '@/components/auth/AuthModal';
import { border, shadow, surface } from '@/lib/design-tokens';

const BONKIMALS_GUEST_ALLOWED_KEY = 'bonkimals_guest_allowed';

function readBonkimalsGuestAllowed(): boolean {
  try {
    return sessionStorage.getItem(BONKIMALS_GUEST_ALLOWED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Bonkimals is open to everyone. The lobby is public; direct room links offer
 * unauthenticated visitors a choice to sign in or continue as a guest.
 */
export function RequireBonkimalsPlayer() {
  const { status } = useAuth();
  const { tr } = useLanguage();
  const theme = useTheme();
  const mode = theme.palette.mode;
  const location = useLocation();
  const [guestAllowed, setGuestAllowed] = useState<boolean>(readBonkimalsGuestAllowed);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const isLocalOrBotRoom = /^\/bonkimals\/rooms\/(BOT|LOCAL)[-_]/i.test(location.pathname);
  if (isLocalOrBotRoom) {
    return <Outlet />;
  }
  if (status === 'loading') {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          width: '100%',
        }}
      >
        <CircularProgress size={36} thickness={4} aria-label="Loading page" />
      </Box>
    );
  }
  if (status === 'authenticated' || guestAllowed) {
    return <Outlet />;
  }

  const handleJoinAsGuest = () => {
    try {
      sessionStorage.setItem(BONKIMALS_GUEST_ALLOWED_KEY, '1');
    } catch {
      // Allow rendering the room even if sessionStorage is restricted.
    }
    setGuestAllowed(true);
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: { xs: 2, sm: 3 },
        pt: { xs: 8, sm: 4 },
        pb: 4,
        boxSizing: 'border-box',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          p: { xs: 2.5, sm: 3.5 },
          borderRadius: '20px',
          bgcolor: surface('card', mode),
          border: `1px solid ${border('default', mode)}`,
          boxShadow: shadow('panel', mode),
          backdropFilter: 'blur(16px)',
        }}
      >
        <Stack spacing={2}>
          <Box>
            <Typography
              variant="h5"
              component="h1"
              sx={{ fontWeight: 800, mb: 0.75, fontSize: { xs: '1.25rem', sm: '1.45rem' } }}
            >
              {tr('bonkimalsGuard.title')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              {tr('bonkimalsGuard.description')}
            </Typography>
          </Box>

          <Stack spacing={1.25}>
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={() => setAuthModalOpen(true)}
              sx={{ minHeight: 46, borderRadius: '12px', fontWeight: 800, textTransform: 'none' }}
            >
              {tr('bonkimalsGuard.signInCta')}
            </Button>
            <Button
              variant="outlined"
              size="large"
              fullWidth
              onClick={handleJoinAsGuest}
              sx={{ minHeight: 46, borderRadius: '12px', fontWeight: 700, textTransform: 'none' }}
            >
              {tr('bonkimalsGuard.joinGuestCta')}
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </Box>
  );
}
