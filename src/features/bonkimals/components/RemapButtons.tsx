import React from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';

import type { BonkimalsSettings } from '../lib/bonkimalsSettings';
import {
  DEFAULT_KEYMAP,
  REMAP_ACTIONS,
  type KeyMap,
  type RemappableAction,
  getKeyForAction,
  loadKeymap,
} from '../lib/bonkimalsKeymap';

export interface RemapButtonsProps {
  open: boolean;
  vi: boolean;
  settings: BonkimalsSettings;
  keymap?: KeyMap;
  onClose: () => void;
  onKeymapChange: (action: string, key: string) => void;
  onResetKeymap: () => void;
}

export type RemapKeyResolution =
  | { kind: 'cancel' }
  | { kind: 'ignore' }
  | { kind: 'bind'; normalizedKey: string };

export function resolveRemapKeyEvent(key: string): RemapKeyResolution {
  if (key === 'Escape') return { kind: 'cancel' };
  if (!key || key === 'Unidentified' || key === 'Dead' || key === 'Process') {
    return { kind: 'ignore' };
  }
  if (key === ' ') return { kind: 'bind', normalizedKey: 'Space' };
  const normalized = key.length === 1 ? key.toUpperCase() : key;
  return { kind: 'bind', normalizedKey: normalized };
}

export function RemapButtons({
  open,
  vi,
  settings: _settings,
  keymap: keymapProp,
  onClose,
  onKeymapChange,
  onResetKeymap,
}: RemapButtonsProps): React.JSX.Element | null {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const keymap = keymapProp ?? loadKeymap();
  const [focusedAction, setFocusedAction] = React.useState<RemappableAction | null>(null);
  const [listening, setListening] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setFocusedAction(null);
      setListening(false);
    }
  }, [open]);

  const actionLabel = (action: RemappableAction): { en: string; vi: string } => {
    switch (action) {
      case 'jump': return { en: 'Jump', vi: 'Nhảy' };
      case 'dash': return { en: 'Dash', vi: 'Lướt' };
      case 'punch': return { en: 'Punch / Charged Punch', vi: 'Tát / Tát Nạp' };
      case 'grab_left': return { en: 'Grab Left', vi: 'Túm Trái' };
      case 'grab_right': return { en: 'Grab Right', vi: 'Túm Phải' };
      case 'drop_weapon': return { en: 'Drop Weapon', vi: 'Bỏ Vũ Khí' };
      case 'skill': return { en: 'Skill', vi: 'Chiêu' };
      case 'ultimate': return { en: 'Ultimate', vi: 'Tuyệt Kỹ' };
      case 'headbutt': return { en: 'Headbutt', vi: 'Cụng Đầu' };
      case 'block': return { en: 'Block / Guard', vi: 'Đỡ Đòn' };
      case 'crouch': return { en: 'Crouch / Duck', vi: 'Cúi Né' };
      case 'wake_up': return { en: 'Wake Up Ally', vi: 'Lay Đồng Đội' };
      case 'kick': return { en: 'Kick', vi: 'Đá' };
      case 'haunt': return { en: 'Haunt (Ghost)', vi: 'Phá Rối (Ma)' };
      case 'emote': return { en: 'Emote Wheel', vi: 'Biểu Cảm' };
    }
  };

  React.useEffect(() => {
    if (!open || !listening) return undefined;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const res = resolveRemapKeyEvent(e.key);
      if (res.kind === 'cancel') {
        setListening(false);
        setFocusedAction(null);
        return;
      }
      if (res.kind === 'bind' && focusedAction) {
        onKeymapChange(focusedAction, res.normalizedKey);
        setListening(false);
        setFocusedAction(null);
      }
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [open, listening, focusedAction, onKeymapChange]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      disablePortal={typeof document === 'undefined'}
      data-testid="bonkimals-keymap-modal"
    >
      <DialogTitle sx={{ fontWeight: 900, textAlign: 'center', pb: 1, color: 'text.primary' }}>
        {vi ? 'Cài Đặt Gán Phím' : 'Keymap Settings'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Box
            sx={{
              bgcolor: isDark ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)',
              borderRadius: '8px',
              p: 1,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {vi ? 'Nhấn phím mới cho hành động' : 'Press new key for action'}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ my: 1 }}>
              {vi ? 'ESC để bỏ qua / Cancel' : 'Esc to cancel / Cancel'}
            </Typography>
          </Box>

          {REMAP_ACTIONS.map((action) => {
            const label = actionLabel(action)[vi ? 'vi' : 'en'];
            const currentKey = getKeyForAction(keymap, action);
            const isRemapped = currentKey !== DEFAULT_KEYMAP[action];

            return (
              <Box
                key={action}
                sx={{
                  py: 0.5,
                  borderBottom: isRemapped ? '1px dashed #e2e8f0' : 'none',
                  bgcolor: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.5)',
                  borderRadius: '4px',
                  p: 0.75,
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box sx={{ flexGrow: 1, pl: 1 }}>
                    <Typography variant="body2" fontWeight={600}>
                      {label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {currentKey}
                    </Typography>
                  </Box>
                  <Button
                    variant={focusedAction === action && listening ? 'contained' : 'outlined'}
                    color={focusedAction === action && listening ? 'warning' : 'primary'}
                    size="small"
                    data-testid={`remap-action-${action}`}
                    onClick={() => {
                      if (focusedAction === action && listening) {
                        setFocusedAction(null);
                        setListening(false);
                      } else {
                        setFocusedAction(action);
                        setListening(true);
                      }
                    }}
                  >
                    {focusedAction === action && listening
                      ? (vi ? 'Nhấn phím…' : 'Press key…')
                      : (vi ? 'Thay đổi' : 'Change')}
                  </Button>
                </Stack>
              </Box>
            );
          })}

          {focusedAction && (
            <Box
              sx={{
                my: 2,
                p: 1,
                borderRadius: '4px',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.9)',
                outline: listening ? '2px solid #f43f5e' : 'none',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 800 }}>
                {vi ? 'Nhấn phím mới cho' : 'Press new key for'} {actionLabel(focusedAction)[vi ? 'vi' : 'en']}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ my: 1 }}>
                {vi ? 'Nhấn phím để gán / Press key to assign' : 'Press key to assign'}
              </Typography>
            </Box>
          )}

          <Divider />

          <Stack direction="row" justifyContent="flex-end" spacing={1}>
            <Button variant="outlined" size="small" sx={{ flexGrow: 1 }} onClick={onClose}>
              {vi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              variant="contained"
              sx={{ flexGrow: 1, background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)' }}
              onClick={() => {
                onResetKeymap();
                onClose();
              }}
            >
              {vi ? 'Đặt Lại Mặc Định' : 'Reset to Default'}
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
