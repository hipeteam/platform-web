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
import { useTheme } from '@mui/material/styles';
import {
  Logout as LogoutIcon,
  PlayArrow as PlayArrowIcon,
  School as SchoolIcon,
  VolumeOff as VolumeOffIcon,
  VolumeUp as VolumeUpIcon,
} from '@mui/icons-material';
import { type ArenaSizePreset, type BonkimalsSettings, type FpsLimitPreset, type GraphicsQuality } from '../lib/bonkimalsSettings';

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
  onOpenRemap: () => void;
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
  onOpenRemap,
}: PauseSettingsModalProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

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
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.96)' : '#fffdfb',
          color: 'text.primary',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(203, 213, 225, 0.75)',
          boxShadow: isDark
            ? '0 24px 60px rgba(0, 0, 0, 0.55)'
            : '0 20px 50px rgba(15, 23, 42, 0.28)',
          px: 0.5,
          py: 0.5,
          maxHeight: 'calc(100dvh - 48px)',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 900, textAlign: 'center', py: 1, fontSize: '1.05rem', color: 'text.primary', flexShrink: 0 }}>
        {vi ? 'Tạm dừng' : 'Paused'}
      </DialogTitle>
      <DialogContent sx={{ overflowY: 'auto', py: 0.75, px: 2 }}>
        <Stack spacing={1} sx={{ pt: 0.25 }}>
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

          <Typography variant="body2" sx={{ fontWeight: 900, color: 'text.secondary', mb: 1, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.08em' }}>
            {vi ? 'ÂM THANH' : 'AUDIO'}
          </Typography>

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

          <Divider />

          <Typography variant="body2" sx={{ fontWeight: 900, color: 'text.secondary', mb: 1, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.08em' }}>
            {vi ? 'HIỂN THỊ' : 'VISUAL'}
          </Typography>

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
              {vi ? 'Giới hạn FPS' : 'FPS Limit'}
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={settings.fpsLimit ?? '60'}
              onChange={(_, val: FpsLimitPreset | null) => {
                if (val) onSettingsChange({ ...settings, fpsLimit: val });
              }}
            >
              <ToggleButton value="30" data-testid="bonkimals-fps-30" sx={{ fontWeight: 800 }}>
                30 FPS
              </ToggleButton>
              <ToggleButton value="60" data-testid="bonkimals-fps-60" sx={{ fontWeight: 800 }}>
                60 FPS
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Typography variant="body2" sx={{ fontWeight: 800 }}>
              {vi ? 'Chế độ cao tương phản' : 'High Contrast Mode'}
            </Typography>
            <Switch
              data-testid="bonkimals-pause-high-contrast"
              checked={settings.highContrast === 'on'}
              onChange={(_, val: boolean) => onSettingsChange({ ...settings, highContrast: val ? 'on' : 'off' })}
            />
          </Stack>

          <Divider />

          <Typography variant="body2" sx={{ fontWeight: 900, color: 'text.secondary', mb: 1, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.08em' }}>
            {vi ? 'SÀN ĐẤU & CAMERA' : 'ARENA & CAMERA'}
          </Typography>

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

          <Box>
            <Typography variant="body2" sx={{ fontWeight: 800, mb: 0.75 }}>
              {vi ? 'Vùng chết tay cầm' : 'Gamepad Deadzone'}
            </Typography>
            <Slider
              size="small"
              min={0.05}
              max={0.40}
              step={0.05}
              value={settings.gamepadDeadzone}
              onChange={(_, val) => {
                const v = typeof val === 'number' ? val : val[0];
                onSettingsChange({ ...settings, gamepadDeadzone: v });
              }}
              aria-label={vi ? 'Vùng chết tay cầm' : 'Gamepad Deadzone'}
              valueLabelDisplay="auto"
            />
          </Box>

          <Divider />

          <Typography variant="body2" sx={{ fontWeight: 900, color: 'text.secondary', mb: 1, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.08em' }}>
            {vi ? 'ĐIỀU KHIỂN' : 'CONTROLS'}
          </Typography>

          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Typography variant="body2" sx={{ fontWeight: 800 }}>
              {vi ? 'Gán phím điều khiển' : 'Keymap / Buttons'}
            </Typography>
            <Button
              variant="outlined"
              size="small"
              data-testid="bonkimals-pause-remap-btn"
              sx={{ borderRadius: '999px', px: 1.5, fontWeight: 800, minWidth: 0 }}
              onClick={onOpenRemap}
            >
              {vi ? 'Đổi phím' : 'Remap'}
            </Button>
          </Stack>

          <Divider />

          <Stack direction="row" spacing={1}>
            <Button
              fullWidth
              variant="outlined"
              size="small"
              startIcon={<SchoolIcon />}
              onClick={onOpenTutorial}
              sx={{ borderRadius: '999px', fontWeight: 800, py: 0.75, whiteSpace: 'nowrap' }}
            >
              {vi ? 'Hướng dẫn 45s' : '45s Tutorial'}
            </Button>

            <Button
              fullWidth
              data-testid="bonkimals-pause-leave"
              variant="outlined"
              size="small"
              color="error"
              startIcon={<LogoutIcon />}
              onClick={onLeaveRoom}
              sx={{ borderRadius: '999px', fontWeight: 800, py: 0.75, whiteSpace: 'nowrap' }}
            >
              {vi ? 'Rời phòng' : 'Leave room'}
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
