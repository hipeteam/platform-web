import React from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Slider,
  Stack,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import {
  Logout as LogoutIcon,
  PlayArrow as PlayArrowIcon,
  School as SchoolIcon,
  VolumeOff as VolumeOffIcon,
  VolumeUp as VolumeUpIcon,
} from '@mui/icons-material';
import { type ArenaSizePreset, type BonkimalsSettings, type GraphicsQuality } from '../lib/bonkimalsSettings';

export interface PauseSettingsModalProps {
  open: boolean;
  vi: boolean;
  muted: boolean;
  settings: BonkimalsSettings;
  onResume: () => void;
  onToggleMute: () => void;
  onSettingsChange: (next: BonkimalsSettings) => void;
  onOpenTutorial: () => void;
  onLeaveRoom: () => void;
}

export function PauseSettingsModal({
  open,
  vi,
  muted,
  settings,
  onResume,
  onToggleMute,
  onSettingsChange,
  onOpenTutorial,
  onLeaveRoom,
}: PauseSettingsModalProps): React.JSX.Element {
  return (
    <Dialog
      open={open}
      onClose={onResume}
      maxWidth="xs"
      fullWidth
      disablePortal={typeof document === 'undefined'}
      data-testid="bonkimals-pause-modal"
      PaperProps={{
        sx: {
          borderRadius: '24px',
          bgcolor: '#fffdfb',
          color: '#1e293b',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.28)',
          px: 0.5,
          py: 0.5,
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 900, textAlign: 'center', pb: 1, color: '#1e293b' }}>
        {vi ? 'Tạm dừng' : 'Paused'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <Button
            data-testid="bonkimals-pause-resume"
            variant="contained"
            size="large"
            startIcon={<PlayArrowIcon />}
            onClick={onResume}
            sx={{
              borderRadius: '999px',
              fontWeight: 900,
              py: 1.1,
              background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
              boxShadow: '0 8px 20px rgba(244, 63, 94, 0.35)',
              '&:hover': { background: 'linear-gradient(135deg, #e11d48 0%, #db2777 100%)' },
            }}
          >
            {vi ? 'Tiếp tục' : 'Resume'}
            <Box
              component="span"
              sx={{
                ml: 1,
                px: 0.75,
                py: 0.15,
                borderRadius: '6px',
                fontSize: '0.68rem',
                fontWeight: 800,
                bgcolor: 'rgba(255,255,255,0.22)',
              }}
            >
              ESC
            </Box>
          </Button>

          <Divider />

          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={1} alignItems="center">
              {muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
              <Typography variant="body2" sx={{ fontWeight: 800 }}>
                {vi ? 'Âm thanh' : 'Sound'}
              </Typography>
            </Stack>
            <Switch
              data-testid="bonkimals-pause-mute"
              checked={!muted}
              onChange={onToggleMute}
            />
          </Stack>

          <Box>
            <Typography variant="body2" sx={{ fontWeight: 800, mb: 0.75 }}>
              {vi ? 'Đồ hoạ' : 'Graphics'}
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={settings.graphicsQuality}
              onChange={(_, val: GraphicsQuality | null) => {
                if (val) onSettingsChange({ ...settings, graphicsQuality: val });
              }}
            >
              <ToggleButton value="low" data-testid="bonkimals-graphics-low" sx={{ fontWeight: 800 }}>
                {vi ? 'Thấp' : 'Low'}
              </ToggleButton>
              <ToggleButton value="medium" data-testid="bonkimals-graphics-medium" sx={{ fontWeight: 800 }}>
                {vi ? 'Vừa' : 'Med'}
              </ToggleButton>
              <ToggleButton value="high" data-testid="bonkimals-graphics-high" sx={{ fontWeight: 800 }}>
                {vi ? 'Cao' : 'High'}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box>
            <Typography variant="body2" sx={{ fontWeight: 800, mb: 0.75 }}>
              {vi ? 'Kích thước sàn đấu' : 'Arena Size'}
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={settings.arenaSize}
              onChange={(_, val: ArenaSizePreset | null) => {
                if (val) onSettingsChange({ ...settings, arenaSize: val });
              }}
            >
              <ToggleButton value="small" data-testid="bonkimals-arena-small" sx={{ fontWeight: 800 }}>
                {vi ? 'Nhỏ' : 'Small'}
              </ToggleButton>
              <ToggleButton value="normal" data-testid="bonkimals-arena-normal" sx={{ fontWeight: 800 }}>
                {vi ? 'Chuẩn' : 'Normal'}
              </ToggleButton>
              <ToggleButton value="large" data-testid="bonkimals-arena-large" sx={{ fontWeight: 800 }}>
                {vi ? 'Rộng' : 'Large'}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" sx={{ fontWeight: 800 }}>
                {vi ? 'Độ nhạy camera' : 'Camera Sensitivity'}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>
                {settings.cameraSensitivity.toFixed(1)}x
              </Typography>
            </Stack>
            <Slider
              size="small"
              min={0.4}
              max={2.0}
              step={0.1}
              value={settings.cameraSensitivity}
              onChange={(_, val) => {
                const v = typeof val === 'number' ? val : val[0];
                onSettingsChange({ ...settings, cameraSensitivity: v });
              }}
              aria-label={vi ? 'Độ nhạy camera' : 'Camera Sensitivity'}
            />
          </Box>

          <Divider />

          <Button
            variant="outlined"
            startIcon={<SchoolIcon />}
            onClick={onOpenTutorial}
            sx={{ borderRadius: '999px', fontWeight: 800 }}
          >
            {vi ? 'Hướng dẫn 45s' : '45s Tutorial'}
          </Button>

          <Button
            data-testid="bonkimals-pause-leave"
            variant="outlined"
            color="error"
            startIcon={<LogoutIcon />}
            onClick={onLeaveRoom}
            sx={{ borderRadius: '999px', fontWeight: 800 }}
          >
            {vi ? 'Rời phòng' : 'Leave room'}
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
