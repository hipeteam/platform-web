import React from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';

export const BONKIMALS_TUTORIAL_STORAGE_KEY = 'bonkimals:tutorial_completed_v1';
export const TUTORIAL_DURATION_SEC = 45;

export interface TutorialStepDef {
  id: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  keys: readonly string[];
  practiceLabelVi: string;
  practiceLabelEn: string;
  feedbackVi: string;
  feedbackEn: string;
}

export const TUTORIAL_STEPS: readonly TutorialStepDef[] = [
  {
    id: 'move_jump_dash',
    titleVi: '1. Di chuyển, Nhảy & Lướt',
    titleEn: '1. Move, Jump & Dash',
    descVi: 'Dùng WASD / Joystick để di chuyển trong đấu trường 3D, nhấn Space để nhảy vượt chướng ngại vật và Shift để lướt nhanh húc đối thủ.',
    descEn: 'Use WASD / Joystick to move across the 3D arena, Space to jump over hazards, and Shift to dash into rivals.',
    keys: ['WASD / Joystick', 'Space', 'Shift'],
    practiceLabelVi: 'Thử Nhảy & Lướt',
    practiceLabelEn: 'Test Jump & Dash',
    feedbackVi: 'Đã khớp động tác chạy + nhảy 3D!',
    feedbackEn: '3D Move & Jump synced!',
  },
  {
    id: 'combat_ko',
    titleVi: '2. Đòn Cận Chiến, Đấm Tụ Lực & KO',
    titleEn: '2. Combat, Charged Punch & KO',
    descVi: 'Nhấn J để đấm trái/phải (giữ 0.6s tung Charged Punch), K để đá ngang hoặc Dropkick trên không, H để húc đầu làm đầy thanh Dizzy gây KO 3–5s.',
    descEn: 'Press J to punch (hold 0.6s for Charged Punch), K for Kick/Dropkick, and H to Headbutt, filling the Dizzy meter for a 3–5s KO.',
    keys: ['J (Hold 0.6s)', 'K (Kick/Dropkick)', 'H (Headbutt)'],
    practiceLabelVi: 'Thử Đấm Tụ Lực',
    practiceLabelEn: 'Test Charged Punch',
    feedbackVi: 'Đấm tụ lực trúng mục tiêu — Dizzy +45!',
    feedbackEn: 'Charged Punch landed — Dizzy +45!',
  },
  {
    id: 'grab_carry',
    titleVi: '3. Túm 2 Tay Độc Lập & Khiêng Kẹo',
    titleEn: '3. 2-Hand Grab & Carry',
    descVi: 'Giữ Q (Tay trái) / U (Tay phải) để túm đối thủ bị KO, bám mép sàn leo lên hoặc 2 người hợp lực khiêng Kẹo Khổng Lồ. Nhấn F để gọi đồng đội tỉnh dậy.',
    descEn: 'Hold Q (Left Hand) / U (Right Hand) to grab KO rivals, climb ledges, or team-carry Giant Candy. Press F to wake up an ally.',
    keys: ['Q (Grab L)', 'U (Grab R)', 'F (Wake-up)'],
    practiceLabelVi: 'Thử Túm 2 Tay',
    practiceLabelEn: 'Test 2-Hand Grab',
    feedbackVi: 'Đã gắn khớp Grab L/R & sẵn sàng ném!',
    feedbackEn: 'Dual-hand Grab joint locked!',
  },
  {
    id: 'weapons_ghost',
    titleVi: '4. 12 Vũ Khí 3D, Chiêu Thức & Ghost',
    titleEn: '4. 12 3D Weapons, Skills & Ghost',
    descVi: 'Nhặt 12 vũ khí (Búa, Súng băng, Súng điện, Bom...), nhấn E tung chiêu riêng, nhấp Space liên tục để giãy thoát (Mash) và bay tự do khi thành Ghost.',
    descEn: 'Pick up 12 weapons (Hammer, Freeze/Taser Gun, Bomb...), press E for Signature Skill, Mash Space to escape, and haunt rivals as a Ghost.',
    keys: ['E (Skill)', 'Space (Mash)', 'H (Ghost Haunt)'],
    practiceLabelVi: 'Thử Vũ Khí & Ghost',
    practiceLabelEn: 'Test Weapon & Ghost',
    feedbackVi: 'Sẵn sàng vào đấu trường Bonkimals!',
    feedbackEn: 'Ready for the Bonkimals arena!',
  },
];

export interface TutorialState {
  stepIdx: number;
  remainingSec: number;
  practiced: Record<string, boolean>;
  manualNav: boolean;
  completed: boolean;
}

export type TutorialReducerAction =
  | { type: 'RESET' }
  | { type: 'TICK' }
  | { type: 'PRACTICE' }
  | { type: 'NEXT' }
  | { type: 'PREV' }
  | { type: 'JUMP'; index: number }
  | { type: 'FINISH' };

export function createInitialTutorialState(): TutorialState {
  return {
    stepIdx: 0,
    remainingSec: TUTORIAL_DURATION_SEC,
    practiced: {},
    manualNav: false,
    completed: false,
  };
}

export function resolveAutoTutorialStep(remainingSec: number): number {
  const elapsed = Math.max(0, TUTORIAL_DURATION_SEC - remainingSec);
  return Math.min(TUTORIAL_STEPS.length - 1, Math.floor(elapsed / 11));
}

export function tutorialReducer(state: TutorialState, action: TutorialReducerAction): TutorialState {
  switch (action.type) {
    case 'RESET':
      return createInitialTutorialState();
    case 'TICK': {
      const nextRemaining = Math.max(0, state.remainingSec - 1);
      const nextStep = state.manualNav ? state.stepIdx : resolveAutoTutorialStep(nextRemaining);
      return {
        ...state,
        remainingSec: nextRemaining,
        stepIdx: nextStep,
        completed: state.completed || nextRemaining === 0,
      };
    }
    case 'PRACTICE': {
      const step = TUTORIAL_STEPS[state.stepIdx];
      if (!step) return state;
      return {
        ...state,
        manualNav: true,
        practiced: { ...state.practiced, [step.id]: true },
      };
    }
    case 'NEXT': {
      const isLast = state.stepIdx >= TUTORIAL_STEPS.length - 1;
      return {
        ...state,
        manualNav: true,
        stepIdx: isLast ? state.stepIdx : state.stepIdx + 1,
        completed: state.completed || isLast,
      };
    }
    case 'PREV':
      return {
        ...state,
        manualNav: true,
        stepIdx: Math.max(0, state.stepIdx - 1),
      };
    case 'JUMP':
      return {
        ...state,
        manualNav: true,
        stepIdx: Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, action.index)),
      };
    case 'FINISH':
      return {
        ...state,
        completed: true,
      };
    default:
      return state;
  }
}

export function markTutorialCompleted(storage?: Pick<Storage, 'setItem'> | null): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    target?.setItem(BONKIMALS_TUTORIAL_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restriction errors in private browsing
  }
}

export function isTutorialCompleted(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    return target?.getItem(BONKIMALS_TUTORIAL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export interface BonkimalsTutorialModalProps {
  open: boolean;
  vi: boolean;
  reducedMotion?: boolean;
  onClose: () => void;
}

export function BonkimalsTutorialModal({
  open,
  vi,
  reducedMotion = false,
  onClose,
}: BonkimalsTutorialModalProps): React.JSX.Element {
  const [state, dispatch] = React.useReducer(tutorialReducer, undefined, createInitialTutorialState);

  React.useEffect(() => {
    if (!open) return;
    dispatch({ type: 'RESET' });
  }, [open]);

  React.useEffect(() => {
    if (!open) return undefined;
    const id = window.setInterval(() => {
      dispatch({ type: 'TICK' });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  React.useEffect(() => {
    if (state.completed) {
      markTutorialCompleted();
    }
  }, [state.completed]);

  const current = TUTORIAL_STEPS[state.stepIdx] ?? TUTORIAL_STEPS[0];
  const progressPct = Math.round(((TUTORIAL_DURATION_SEC - state.remainingSec) / TUTORIAL_DURATION_SEC) * 100);
  const isPracticed = Boolean(state.practiced[current.id]);
  const isLastStep = state.stepIdx >= TUTORIAL_STEPS.length - 1;

  const handleFinish = () => {
    markTutorialCompleted();
    dispatch({ type: 'FINISH' });
    onClose();
  };

  const handleNext = () => {
    if (isLastStep) {
      handleFinish();
      return;
    }
    dispatch({ type: 'NEXT' });
  };

  return (
    <Dialog
      open={open}
      onClose={handleFinish}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        'data-testid': 'bonkimals-tutorial-modal',
        sx: { borderRadius: 3, mx: { xs: 1, sm: 2 } },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} flexWrap="wrap" useFlexGap>
          <Typography variant="h6" component="span" sx={{ fontWeight: 900, fontSize: { xs: '1rem', sm: '1.15rem' } }}>
            {vi ? '🎓 Hướng dẫn nhanh 45s' : '🎓 45s Quick Tutorial'}
          </Typography>
          <Chip
            data-testid="bonkimals-tutorial-timer"
            size="small"
            color={state.remainingSec <= 10 ? 'warning' : 'primary'}
            label={`${state.remainingSec}s`}
            sx={{ fontWeight: 900 }}
          />
        </Stack>
        <LinearProgress
          variant="determinate"
          value={progressPct}
          sx={{
            mt: 1.25,
            height: 6,
            borderRadius: 999,
            transition: reducedMotion ? 'none' : undefined,
          }}
        />
      </DialogTitle>

      <DialogContent sx={{ pt: 1.5 }}>
        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
          {TUTORIAL_STEPS.map((st, idx) => (
            <Chip
              key={st.id}
              size="small"
              clickable
              label={`${idx + 1}/4`}
              color={idx === state.stepIdx ? 'primary' : state.practiced[st.id] ? 'success' : 'default'}
              variant={idx === state.stepIdx ? 'filled' : 'outlined'}
              onClick={() => dispatch({ type: 'JUMP', index: idx })}
              sx={{ fontWeight: 800 }}
            />
          ))}
        </Stack>

        <Paper
          variant="outlined"
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: 2.5,
            transition: reducedMotion ? 'none' : 'border-color 180ms ease',
            borderColor: isPracticed ? 'success.main' : 'divider',
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 900, mb: 0.75 }}>
            {vi ? current.titleVi : current.titleEn}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, lineHeight: 1.6 }}>
            {vi ? current.descVi : current.descEn}
          </Typography>

          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
            {current.keys.map((k) => (
              <Chip key={k} size="small" label={k} variant="outlined" sx={{ fontWeight: 800, fontFamily: 'monospace' }} />
            ))}
          </Stack>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Button
              data-testid={`tutorial-practice-${current.id}`}
              variant={isPracticed ? 'outlined' : 'contained'}
              color={isPracticed ? 'success' : 'secondary'}
              size="small"
              onClick={() => dispatch({ type: 'PRACTICE' })}
              sx={{ borderRadius: '999px', fontWeight: 800 }}
            >
              {vi ? current.practiceLabelVi : current.practiceLabelEn}
            </Button>
            {isPracticed && (
              <Typography
                data-testid="bonkimals-tutorial-feedback"
                variant="caption"
                color="success.main"
                sx={{ fontWeight: 800 }}
              >
                ✓ {vi ? current.feedbackVi : current.feedbackEn}
              </Typography>
            )}
          </Box>
        </Paper>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={handleFinish} color="inherit" sx={{ fontWeight: 700, borderRadius: '999px' }}>
          {vi ? 'Bỏ qua' : 'Skip'}
        </Button>
        <Stack direction="row" spacing={1}>
          <Button
            onClick={() => dispatch({ type: 'PREV' })}
            disabled={state.stepIdx === 0}
            variant="outlined"
            sx={{ fontWeight: 800, borderRadius: '999px' }}
          >
            {vi ? 'Trước' : 'Back'}
          </Button>
          <Button
            data-testid="bonkimals-tutorial-next"
            onClick={handleNext}
            variant="contained"
            sx={{ fontWeight: 800, borderRadius: '999px' }}
          >
            {isLastStep ? (vi ? 'Hoàn thành' : 'Finish') : (vi ? 'Tiếp theo' : 'Next')}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
