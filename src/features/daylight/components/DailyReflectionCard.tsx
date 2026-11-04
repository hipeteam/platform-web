import React, { useState } from 'react';
import { Card, CardContent, Typography, Box, TextField, Button, useTheme, Chip } from '@mui/material';
import {
  SelfImprovement as MindfulIcon,
  Check as SaveIcon,
  Psychology as PromptIcon,
} from '@mui/icons-material';
import { DAILY_PROMPTS } from '../services/quoteData';
import { Language } from '../types/daylight.types';

interface DailyReflectionCardProps {
  lang: Language;
}

export const DailyReflectionCard: React.FC<DailyReflectionCardProps> = ({ lang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [promptIndex] = useState(() => Math.floor(Math.random() * DAILY_PROMPTS.length));
  const [reflectionText, setReflectionText] = useState(() => {
    try {
      const todayKey = `daylight-reflection-${new Date().toISOString().slice(0, 10)}`;
      return localStorage.getItem(todayKey) || '';
    } catch {
      return '';
    }
  });
  const [saved, setSaved] = useState(false);

  const prompt = DAILY_PROMPTS[promptIndex] || DAILY_PROMPTS[0];

  const handleSave = () => {
    try {
      const todayKey = `daylight-reflection-${new Date().toISOString().slice(0, 10)}`;
      localStorage.setItem(todayKey, reflectionText);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      // Storage unavailable or quota exceeded
    }
  };

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '20px',
        backgroundColor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
        boxShadow: isDark
          ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
          : '0 8px 25px -4px rgba(148, 163, 184, 0.15)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <MindfulIcon sx={{ color: '#8b5cf6', fontSize: '1.3rem' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {lang === 'vi' ? 'Chiêm nghiệm ngày' : 'Daily Reflection'}
            </Typography>
          </Box>
          <Chip
            icon={<PromptIcon sx={{ fontSize: '0.85rem !important' }} />}
            label={lang === 'vi' ? 'Gợi mở' : 'Prompt'}
            size="small"
            sx={{
              fontWeight: 700,
              fontSize: '0.7rem',
              bgcolor: isDark ? 'rgba(139, 92, 246, 0.2)' : '#ede9fe',
              color: '#8b5cf6',
            }}
          />
        </Box>

        {/* Prompt Question */}
        <Typography
          variant="body1"
          sx={{
            fontWeight: 600,
            color: isDark ? '#e2e8f0' : '#1e293b',
            lineHeight: 1.5,
            mb: 2,
            fontStyle: 'italic',
          }}
        >
          “{prompt.question[lang]}”
        </Typography>

        {/* Note input */}
        <TextField
          multiline
          rows={3}
          fullWidth
          placeholder={
            lang === 'vi'
              ? 'Viết suy nghĩ ngắn của bạn... (chỉ lưu trên máy bạn)'
              : 'Jot down a quick thought... (saved locally)'
          }
          value={reflectionText}
          onChange={(e) => setReflectionText(e.target.value)}
          sx={{
            mb: 2,
            '& .MuiInputBase-root': {
              borderRadius: '12px',
              fontSize: '0.875rem',
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.5)' : '#ffffff',
              color: isDark ? '#ffffff' : '#0f172a',
            },
          }}
        />

        {/* Save button */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            size="small"
            variant="contained"
            color="primary"
            startIcon={saved ? <SaveIcon /> : undefined}
            onClick={handleSave}
            sx={{
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.8rem',
              px: 2,
            }}
          >
            {saved
              ? lang === 'vi'
                ? 'Đã lưu cục bộ'
                : 'Saved locally'
              : lang === 'vi'
              ? 'Lưu chiêm nghiệm'
              : 'Save Reflection'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};
