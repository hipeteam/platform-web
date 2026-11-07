import { useEffect, useRef, useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography, useTheme } from '@mui/material';
import { useAuth } from '@/lib/auth-context';
import type { Language } from '../types/daylight.types';
import { birthProfile, dayFortune, fortuneSeenKey, readBirthYear, saveBirthYear } from '../services/dayFortune';

type DayFortuneCardProps = {
  lang: Language;
};

function markFortuneSeen(date: Date) {
  try {
    localStorage.setItem(fortuneSeenKey(date), '1');
  } catch {
    // ignore
  }
}

function fortuneAlreadySeen(date: Date): boolean {
  try {
    return localStorage.getItem(fortuneSeenKey(date)) === '1';
  } catch {
    return false;
  }
}

export const DayFortuneCard: React.FC<DayFortuneCardProps> = ({ lang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { user } = useAuth();
  const [now] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const [birthYear, setBirthYear] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const editingRef = useRef(false);
  editingRef.current = editing;

  useEffect(() => {
    if (fortuneAlreadySeen(now)) return undefined;
    const timer = window.setTimeout(() => setOpen(true), 400);
    return () => window.clearTimeout(timer);
  }, [now]);

  useEffect(() => {
    const reload = (resetDraft: boolean) => {
      const saved = user ? readBirthYear(user.id) : null;
      setBirthYear(saved);
      if (!resetDraft && editingRef.current) return;
      setDraft(saved ? String(saved) : '');
      setError('');
      if (resetDraft) setEditing(false);
    };
    reload(true);
    const onYear = () => reload(false);
    window.addEventListener('daylight-birth-year', onYear);
    return () => window.removeEventListener('daylight-birth-year', onYear);
  }, [user?.id]);

  const fortune = dayFortune({
    lang,
    date: now,
    displayName: user?.displayName || user?.username,
    birthYear: user ? birthYear : null,
  });

  const close = () => {
    markFortuneSeen(now);
    setOpen(false);
  };

  const save = () => {
    if (!user) return;
    const year = Number(draft);
    if (!birthProfile(year)) {
      setError(lang === 'vi' ? 'Năm sinh từ 1930 đến 2020.' : 'Use a birth year from 1930 to 2020.');
      return;
    }
    saveBirthYear(user.id, year);
    setBirthYear(year);
    setEditing(false);
    setError('');
  };

  const ink = isDark ? '#f8fafc' : '#0f172a';
  const mute = isDark ? '#dbe4ee' : '#475569';

  return (
    <>
      <Button
        size="small"
        onClick={() => setOpen(true)}
        sx={{ mb: 0.8, px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#fbbf24' : '#b45309' }}
      >
        {lang === 'vi' ? 'Thầy phán hôm nay' : 'Today’s reading'}
      </Button>

      <Dialog
        open={open}
        onClose={close}
        aria-labelledby="day-fortune-title"
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: {
            borderRadius: '16px',
            backgroundColor: isDark ? '#4b5d78' : '#ffffff',
            backgroundImage: 'none',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(226, 232, 240, 0.9)'}`,
            borderTop: `4px solid ${fortune.accent}`,
            boxShadow: isDark ? '0 20px 50px rgba(0, 0, 0, 0.45)' : '0 18px 44px rgba(15, 23, 42, 0.18)',
          },
        }}
      >
        <DialogTitle id="day-fortune-title" sx={{ fontWeight: 800, color: ink, pb: 0.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: fortune.accent, flexShrink: 0 }} />
            {fortune.title}
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ color: isDark ? '#e2e8f0' : '#334155', fontSize: '0.98rem', fontWeight: 650, lineHeight: 1.55 }}>
            {fortune.detail}
          </Typography>
          {fortune.note && (
            <Typography sx={{ mt: 0.8, color: mute, fontSize: '0.82rem', lineHeight: 1.45 }}>
              {fortune.note}
            </Typography>
          )}

          {user && (editing || birthYear == null) && (
            <Box sx={{ mt: 1.4, display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'flex-start' }}>
              <TextField
                size="small"
                type="number"
                label={lang === 'vi' ? 'Năm sinh' : 'Birth year'}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setError('');
                }}
                error={Boolean(error)}
                helperText={error || (lang === 'vi' ? 'Năm sinh đủ cho con giáp và mệnh.' : 'The year is enough for your animal and element.')}
                inputProps={{ 'aria-label': lang === 'vi' ? 'Năm sinh' : 'Birth year' }}
                sx={{ width: { xs: '100%', sm: 180 } }}
              />
              <Button
                variant="contained"
                onClick={save}
                sx={{ mt: { xs: 0, sm: 0.4 }, textTransform: 'none', fontWeight: 800, bgcolor: '#fbbf24', color: '#0f172a', '&:hover': { bgcolor: '#f59e0b' } }}
              >
                {lang === 'vi' ? 'Lưu năm sinh' : 'Save year'}
              </Button>
            </Box>
          )}

          {user && birthYear != null && !editing && (
            <Button
              size="small"
              onClick={() => setEditing(true)}
              sx={{ mt: 0.6, px: 0, textTransform: 'none', fontWeight: 700, color: isDark ? '#fbbf24' : '#b45309' }}
            >
              {lang === 'vi' ? 'Đổi năm sinh' : 'Change birth year'}
            </Button>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} variant="contained" sx={{ textTransform: 'none', fontWeight: 800, bgcolor: '#fbbf24', color: '#0f172a', '&:hover': { bgcolor: '#f59e0b' } }}>
            {lang === 'vi' ? 'Nghe rồi' : 'Heard'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
