import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  useTheme,
  TextField,
  IconButton,
  Checkbox,
  LinearProgress,
  Chip,
  Button,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  DeleteOutline as DeleteIcon,
  AutoAwesome as SparkleIcon,
  EmojiEvents as TrophyIcon,
  RestartAlt as ResetIcon,
  CheckCircle as DoneAllIcon,
  LightbulbOutlined as IdeaIcon,
  Star as StarIcon,
} from '@mui/icons-material';
import { isWeekendRest, vietnamWeekday } from '../../services/remainingWorkLine';
import { getTodayKey } from '../../services/waterTrackerService';
import { semantic } from '@/lib/design-tokens';
import { Language } from '../../types/daylight.types';

interface DailyGoalsViewProps {
  lang: Language;
  onGoalsCountChange?: (count: number) => void;
}

interface GoalItem {
  id: string;
  text: string;
  completed: boolean;
}

const PRESET_SUGGESTIONS = {
  vi: [
    '🎯 Task cốt lõi',
    '🚀 Review PR & hỗ trợ team',
    '🏃 Vận động 20p',
    '💡 Đọc tài liệu 15p',
    '🍵 Uống nước & nghỉ mắt',
  ],
  en: [
    '🎯 Core task',
    '🚀 Review PR & team sync',
    '🏃 20m workout',
    '💡 15m tech reading',
    '🍵 Hydrate & rest eyes',
  ],
};

const OFF_DAY_SUGGESTIONS = {
  vi: [
    '🚶 Đi dạo hoặc vận động nhẹ',
    '🍳 Nấu một bữa chậm',
    '📖 Đọc hoặc xem gì đó cho vui',
    '😴 Ngủ nướng, không báo thức',
    '🍵 Uống nước và nghỉ mắt',
  ],
  en: [
    '🚶 A walk or a light workout',
    '🍳 Cook a slow meal',
    '📖 Read or watch something fun',
    '😴 Sleep in, no alarm',
    '🍵 Water and an eye break',
  ],
};

const WORK_STARTER_IDS = ['daily-report', '1', '2'];

function workStarters(lang: Language): GoalItem[] {
  return [
    { id: 'daily-report', text: lang === 'vi' ? '17:30 rồi! Gửi Daily Report & Cập nhật Task hôm nay' : '5:30 PM! Submit Daily Report & Update Tasks', completed: false },
    { id: '1', text: lang === 'vi' ? 'Nhiệm vụ cốt lõi hôm nay' : 'Core task of the day', completed: false },
    { id: '2', text: lang === 'vi' ? 'Review & đồng bộ cùng team' : 'Review & sync with team', completed: false },
  ];
}

function restStarters(lang: Language): GoalItem[] {
  return OFF_DAY_SUGGESTIONS[lang].slice(0, 3).map((text, index) => ({
    id: `off-${index + 1}`,
    text,
    completed: false,
  }));
}

function isUntouchedWorkStarter(items: GoalItem[]): boolean {
  return items.length === WORK_STARTER_IDS.length
    && items.every((item, index) => item.id === WORK_STARTER_IDS[index] && !item.completed);
}

const MOTIVATIONAL_MESSAGES = {
  vi: {
    zero: 'Tiến độ hôm nay',
    started: 'Đang tiến hành ⚡',
    halfway: 'Đạt hơn 50% 🔥',
    done: 'Hoàn thành mục tiêu 🎉',
  },
  en: {
    zero: "Today's progress",
    started: 'In progress ⚡',
    halfway: 'Over 50% done 🔥',
    done: 'All completed 🎉',
  },
};

export const DailyGoalsView: React.FC<DailyGoalsViewProps> = ({ lang, onGoalsCountChange }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isOffDay = isWeekendRest(vietnamWeekday(new Date()));
  const suggestions = isOffDay ? OFF_DAY_SUGGESTIONS[lang] : PRESET_SUGGESTIONS[lang];
  const [goals, setGoals] = useState<GoalItem[]>(() => {
    const starters = isOffDay ? restStarters(lang) : workStarters(lang);
    try {
      const raw = localStorage.getItem(`daylight_goals_${getTodayKey()}`);
      if (raw) {
        const parsed = JSON.parse(raw) as GoalItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (isOffDay && isUntouchedWorkStarter(parsed)) {
            localStorage.setItem(`daylight_goals_${getTodayKey()}`, JSON.stringify(starters));
            return starters;
          }
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return starters;
  });

  const [inputVal, setInputVal] = useState('');

  useEffect(() => {
    onGoalsCountChange?.(goals.length);
  }, [goals.length, onGoalsCountChange]);

  const saveGoals = (updated: GoalItem[]) => {
    setGoals(updated);
    try {
      localStorage.setItem(`daylight_goals_${getTodayKey()}`, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const toggleGoal = (id: string) => {
    const next = goals.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g));
    saveGoals(next);
  };

  const addGoal = (textToAdd?: string) => {
    const text = (textToAdd ?? inputVal).trim();
    if (!text) return;
    if (goals.length >= 5) return; // limit to 5 priorities
    const newGoal: GoalItem = {
      id: Date.now().toString(),
      text,
      completed: false,
    };
    saveGoals([...goals, newGoal]);
    setInputVal('');
  };

  const removeGoal = (id: string) => {
    const next = goals.filter((g) => g.id !== id);
    saveGoals(next);
  };

  const resetToday = () => {
    const reset = goals.map((g) => ({ ...g, completed: false }));
    saveGoals(reset);
  };

  const completedCount = goals.filter((g) => g.completed).length;
  const totalCount = goals.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isAllDone = totalCount > 0 && completedCount === totalCount;

  const getCheerMessage = () => {
    if (isOffDay) {
      if (totalCount === 0 || completedCount === 0) return lang === 'vi' ? 'Hôm nay cứ thong thả' : 'Take the day easy';
      if (completedCount === totalCount) return lang === 'vi' ? 'Xong việc nhẹ rồi 🎉' : 'Light list done 🎉';
      if (completedCount >= totalCount / 2) return lang === 'vi' ? 'Đã xong hơn nửa ✨' : 'More than halfway ✨';
      return lang === 'vi' ? 'Làm nhẹ cũng được' : 'A light start is enough';
    }
    if (totalCount === 0 || completedCount === 0) return MOTIVATIONAL_MESSAGES[lang].zero;
    if (completedCount === totalCount) return MOTIVATIONAL_MESSAGES[lang].done;
    if (completedCount >= totalCount / 2) return MOTIVATIONAL_MESSAGES[lang].halfway;
    return MOTIVATIONAL_MESSAGES[lang].started;
  };

  return (
    <Box
      sx={{
        p: { xs: 2, sm: 2.2 },
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 1.5,
      }}
    >
      {/* Top Header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2, flexWrap: 'nowrap', gap: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: 0.8 }}>
              <StarIcon sx={{ color: '#fbbf24', fontSize: '1.25rem' }} />
              {isOffDay
                ? (lang === 'vi' ? 'Việc nhẹ ngày off' : 'Light plans for the day off')
                : (lang === 'vi' ? 'Top 3 Ưu Tiên Hôm Nay' : 'Top 3 Daily Priorities')}
            </Typography>
            {isAllDone && (
              <Chip
                icon={<TrophyIcon sx={{ fontSize: '0.9rem', color: '#fbbf24 !important' }} />}
                label={lang === 'vi' ? 'Hoàn thành! 🎉' : 'All done! 🎉'}
                size="small"
                sx={{
                  backgroundColor: 'rgba(251, 191, 36, 0.15)',
                  border: '1px solid rgba(251, 191, 36, 0.4)',
                  color: '#fbbf24',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                }}
              />
            )}
          </Box>
        </Box>

        <Tooltip title={lang === 'vi' ? 'Làm mới các việc chưa tích' : 'Reset task checkmarks'}>
          <IconButton
            size="small"
            onClick={resetToday}
            sx={{ color: isDark ? '#94a3b8' : '#64748b', bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)', '&:hover': { bgcolor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)' } }}
          >
            <ResetIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Progress Card & Cheer Message */}
      <Box
        sx={{
          mb: 2.5,
          p: 2,
          borderRadius: '16px',
          bgcolor: isAllDone ? (isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(52, 211, 153, 0.16)') : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
          border: `1px solid ${isAllDone ? 'rgba(52, 211, 153, 0.4)' : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0')}`,
          transition: 'all 0.3s ease',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flex: 1, minWidth: 0 }}>
            {isAllDone ? (
              <DoneAllIcon sx={{ fontSize: '1.1rem', color: isDark ? '#4ade80' : '#16a34a', flexShrink: 0 }} />
            ) : (
              <SparkleIcon sx={{ fontSize: '1.05rem', color: isDark ? '#fbbf24' : '#d97706', flexShrink: 0 }} />
            )}
            <Typography
              variant="body2"
              noWrap
              title={getCheerMessage()}
              sx={{
                color: isAllDone ? (isDark ? '#4ade80' : '#16a34a') : (isDark ? '#e2e8f0' : '#334155'),
                fontWeight: 700,
                fontSize: '0.84rem',
                minWidth: 0,
              }}
            >
              {getCheerMessage()}
            </Typography>
          </Box>
          <Typography
            variant="body2"
            sx={{
              color: isAllDone
                ? semantic('success', isDark ? 'dark' : 'light').text
                : semantic('warning', isDark ? 'dark' : 'light').text,
              fontWeight: 900,
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
          >
            {completedCount}/{totalCount} ({progressPercent}%)
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={progressPercent}
          aria-label={lang === 'vi' ? 'Tiến độ mục tiêu hôm nay' : 'Today goals progress'}
          sx={{
            height: 8,
            borderRadius: 4,
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
            '& .MuiLinearProgress-bar': {
              borderRadius: 4,
              background: isAllDone
                ? 'linear-gradient(90deg, #34d399, #10b981)'
                : 'linear-gradient(90deg, #fbbf24, #f59e0b)',
            },
          }}
        />
      </Box>

      {/* Goals List with Adaptive Density (Maintains exact ~410px balance across 1 to 5 items) */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: goals.length >= 4 ? 0.75 : 1.05, mb: 1.5 }}>
        {goals.map((g, idx) => (
          <Box
            key={g.id}
            onClick={() => toggleGoal(g.id)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              py: goals.length >= 4 ? 0.85 : 1.15,
              px: { xs: 1.2, sm: 1.4 },
              borderRadius: '14px',
              backgroundColor: g.completed ? (isDark ? 'rgba(52, 211, 153, 0.09)' : 'rgba(52, 211, 153, 0.12)') : (isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc'),
              border: g.completed
                ? (isDark ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid rgba(5, 150, 105, 0.4)')
                : (isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0'),
              cursor: 'pointer',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                backgroundColor: g.completed ? (isDark ? 'rgba(52, 211, 153, 0.15)' : 'rgba(52, 211, 153, 0.2)') : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9'),
                borderColor: g.completed ? '#34d399' : (isDark ? 'rgba(251, 191, 36, 0.4)' : '#d97706'),
                transform: 'translateX(3px)',
              },
            }}
          >
            <Checkbox
              checked={g.completed}
              onChange={() => toggleGoal(g.id)}
              onClick={(e) => e.stopPropagation()}
              inputProps={{
                'aria-label': lang === 'vi' ? `Đánh dấu hoàn thành: ${g.text}` : `Mark completed: ${g.text}`,
              }}
              sx={{
                color: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
                '&.Mui-checked': { color: isDark ? '#34d399' : '#059669' },
                p: 0.4,
                mr: 1,
              }}
            />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, minWidth: 0 }}>
                <Chip
                  label={`#${idx + 1}`}
                  size="small"
                  sx={{
                    height: '20px',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    flexShrink: 0,
                    bgcolor: g.completed ? (isDark ? 'rgba(52, 211, 153, 0.2)' : 'rgba(52, 211, 153, 0.18)') : (isDark ? 'rgba(251, 191, 36, 0.15)' : '#fef3c7'),
                    color: g.completed ? (isDark ? '#34d399' : '#059669') : (isDark ? '#fbbf24' : '#b45309'),
                    border: `1px solid ${g.completed ? (isDark ? 'rgba(52, 211, 153, 0.4)' : '#34d399') : (isDark ? 'rgba(251, 191, 36, 0.3)' : '#f59e0b')}`,
                  }}
                />
                <Typography
                  variant="body2"
                  noWrap
                  title={g.text}
                  sx={{
                    fontWeight: g.completed ? 500 : 700,
                    color: g.completed ? '#94a3b8' : (isDark ? '#ffffff' : '#0f172a'),
                    textDecoration: g.completed ? 'line-through' : 'none',
                    minWidth: 0,
                    fontSize: '0.88rem',
                  }}
                >
                  {g.text}
                </Typography>
              </Box>
            </Box>

            <IconButton
              size="small"
              aria-label={lang === 'vi' ? `Xóa mục tiêu: ${g.text}` : `Remove goal: ${g.text}`}
              onClick={(e) => {
                e.stopPropagation();
                removeGoal(g.id);
              }}
              sx={{
                color: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
                '&:hover': { color: '#ef4444', bgcolor: 'rgba(239, 68, 68, 0.1)' },
                ml: 0.8,
              }}
            >
              <DeleteIcon sx={{ fontSize: '1rem' }} />
            </IconButton>
          </Box>
        ))}

        {/* Ghost placeholder slot when only 1 or 2 items exist to prevent empty gaps */}
        {goals.length < 3 && (
          <Box
            onClick={() => {
              const firstUnused = suggestions.find((s) => !goals.some((g) => g.text === s));
              if (firstUnused) addGoal(firstUnused);
            }}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              py: 0.9,
              px: 1.4,
              borderRadius: '14px',
              border: isDark ? '1px dashed rgba(255, 255, 255, 0.15)' : '1px dashed #cbd5e1',
              bgcolor: isDark ? 'rgba(255, 255, 255, 0.015)' : 'rgba(0, 0, 0, 0.015)',
              color: isDark ? '#94a3b8' : '#64748b',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              '&:hover': {
                borderColor: 'rgba(251, 191, 36, 0.45)',
                color: '#fbbf24',
                bgcolor: 'rgba(251, 191, 36, 0.04)',
              },
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 0.6 }}>
              {isOffDay
                ? (lang === 'vi' ? `+ Thêm việc nhẹ #${goals.length + 1}...` : `+ Add a light plan #${goals.length + 1}...`)
                : (lang === 'vi' ? `+ Thêm việc ưu tiên #${goals.length + 1}...` : `+ Add priority #${goals.length + 1}...`)}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Add New Goal Input */}
      {goals.length < 5 && (
        <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
          <TextField
            fullWidth
            size="small"
            inputProps={{
              'aria-label': isOffDay
                ? (lang === 'vi' ? 'Thêm việc nhẹ hôm nay' : 'Add a light plan')
                : (lang === 'vi' ? 'Thêm việc cần làm hôm nay' : 'Add a daily priority'),
            }}
            placeholder={isOffDay
              ? (lang === 'vi' ? 'Thêm việc nhẹ... (Enter)' : 'Add a light plan... (Enter)')
              : (lang === 'vi' ? 'Thêm việc cần làm... (Enter)' : 'Add priority... (Enter)')}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addGoal();
              }
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                borderRadius: '12px',
                color: isDark ? '#ffffff' : '#0f172a',
                fontSize: '0.88rem',
                '& fieldset': { borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : '#cbd5e1' },
                '&:hover fieldset': { borderColor: isDark ? 'rgba(251, 191, 36, 0.4)' : '#d97706' },
                '&.Mui-focused fieldset': { borderColor: isDark ? '#fbbf24' : '#d97706' },
              },
            }}
          />
          <Button
            variant="contained"
            aria-label={lang === 'vi' ? 'Thêm mục tiêu' : 'Add goal'}
            onClick={() => addGoal()}
            disabled={!inputVal.trim()}
            sx={{
              backgroundColor: '#fbbf24',
              color: '#0f172a',
              fontWeight: 800,
              borderRadius: '12px',
              textTransform: 'none',
              px: 2.2,
              '&:hover': { backgroundColor: '#f59e0b', color: '#0f172a' },
            }}
          >
            <AddIcon />
          </Button>
        </Box>
      )}

      {/* Quick Inspiration Pills with Friendly Icon */}
      <Box sx={{ p: 1.8, borderRadius: '14px', bgcolor: isDark ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.05)' : '#e2e8f0'}` }}>
        <Typography variant="caption" sx={{ color: isDark ? '#fbbf24' : '#b45309', display: 'flex', alignItems: 'center', gap: 0.6, mb: 1.2, fontWeight: 800 }}>
          <IdeaIcon sx={{ fontSize: '0.95rem' }} />
          {isOffDay
            ? (lang === 'vi' ? 'Gợi ý ngày off:' : 'Day-off ideas:')
            : (lang === 'vi' ? 'Gợi ý nhanh:' : 'Quick suggestions:')}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
          {suggestions.map((suggestion, i) => (
            <Chip
              key={i}
              label={suggestion}
              size="small"
              onClick={() => addGoal(suggestion)}
              clickable
              sx={{
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#ffffff',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : '#cbd5e1'}`,
                color: isDark ? '#cbd5e1' : '#334155',
                fontSize: '0.74rem',
                fontWeight: 600,
                py: 0.4,
                borderRadius: '8px',
                '&:hover': {
                  backgroundColor: isDark ? 'rgba(251, 191, 36, 0.15)' : '#fef3c7',
                  borderColor: isDark ? 'rgba(251, 191, 36, 0.4)' : '#f59e0b',
                  color: isDark ? '#ffffff' : '#b45309',
                },
              }}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );
};
