import React, { useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  IconButton,
  useTheme,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useAuth, type UserProfile } from '@/lib/auth-context';
import { validateProfile } from '@/lib/account-policy';
import { useLanguage } from '@/lib/language-context';

interface ProfileEditDialogProps {
  open: boolean;
  user: UserProfile;
  onClose: () => void;
}

export const ProfileEditDialog: React.FC<ProfileEditDialogProps> = ({ open, user, onClose }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const { saveProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [email, setEmail] = useState(user.email);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setDisplayName(user.displayName);
      setEmail(user.email);
      setErrorMsg(null);
      setSavedMsg(null);
    }
    wasOpen.current = open;
  }, [open, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const checked = validateProfile({ displayName, email });
    if (!checked.ok) {
      setErrorMsg(checked.message);
      setSavedMsg(null);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const result = await saveProfile(checked.value);
      if (!result.success) {
        setErrorMsg(result.message);
        return;
      }
      setSavedMsg(lang === 'vi' ? 'Đã lưu hồ sơ.' : 'Profile saved.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.96)' : '#ffffff',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
          boxShadow: isDark ? '0 20px 50px rgba(0, 0, 0, 0.55)' : '0 18px 44px rgba(15, 23, 42, 0.16)',
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.2, color: isDark ? '#f8fafc' : '#0f172a' }}>
              {lang === 'vi' ? 'Sửa hồ sơ' : 'Edit profile'}
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#cbd5e1' : '#475569' }}>
              {lang === 'vi' ? `Tên đăng nhập ${user.username} giữ nguyên.` : `Username ${user.username} stays the same.`}
            </Typography>
          </Box>
          <IconButton size="small" onClick={onClose} aria-label={lang === 'vi' ? 'Đóng' : 'Close'} sx={{ color: isDark ? '#cbd5e1' : '#475569' }}>
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>

        {errorMsg && <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{errorMsg}</Alert>}
        {savedMsg && <Alert severity="success" sx={{ mb: 2, borderRadius: '12px' }}>{savedMsg}</Alert>}

        <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.6 }}>
          <TextField
            size="small"
            fullWidth
            label={lang === 'vi' ? 'Tên hiển thị' : 'Display name'}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            inputProps={{ maxLength: 48 }}
          />
          <TextField
            size="small"
            fullWidth
            type="email"
            label="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            inputProps={{ maxLength: 120, autoCapitalize: 'none', spellCheck: false }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            sx={{
              mt: 0.4,
              py: 1,
              borderRadius: '12px',
              fontWeight: 800,
              textTransform: 'none',
              color: '#ffffff',
              background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
            }}
          >
            {loading ? (lang === 'vi' ? 'Đang lưu...' : 'Saving...') : (lang === 'vi' ? 'Lưu hồ sơ' : 'Save profile')}
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
