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
    titleVi: '1. Di chuyển, Nhảy, Chạy Nhanh & Lăn Né',
    titleEn: '1. Move, Jump, Sprint & Commando Roll',
    descVi: 'Dùng WASD (hoặc phím mũi tên) để di chuyển, nhấn Spacebar để nhảy, giữ Left Shift để chạy nhanh (Run), và kết hợp Giữ Left Shift + Chuột giữa / Cuộn chuột (hoặc Shift + C) để Lăn né (Commando Roll).',
    descEn: 'Use WASD (or Arrow keys) to move, Spacebar to jump, hold Left Shift to sprint, and combine Hold Left Shift + Middle Click / Scroll (or Shift + C) for an evasive Commando Roll.',
    keys: ['WASD / Arrows', 'Space (Jump)', 'Left Shift (Run)', 'Shift + MMB/Wheel (Commando Roll)'],
    practiceLabelVi: 'Thử Chạy & Lăn Né',
    practiceLabelEn: 'Test Sprint & Roll',
    feedbackVi: 'Đã khớp động tác chạy + nhảy 3D!',
    feedbackEn: '3D Move & Jump synced!',
  },
  {
    id: 'combat_ko',
    titleVi: '2. Đấm, Đá, Húc Đầu & Đá Bay (Drop Kick)',
    titleEn: '2. Punch, Kick, Headbutt & Drop Kick',
    descVi: 'Nhấp nhanh Chuột trái (LMB) để Đấm, nhấp Chuột phải (RMB) để Đá, nhấn Chuột giữa / Cuộn chuột (hoặc C) để Húc đầu, và kết hợp Spacebar + Chuột phải (RMB) trên không để tung Đá bay (Drop Kick) gây KO!',
    descEn: 'Left Click (LMB) to Punch, Right Click (RMB) to Kick, Middle Click / Scroll Wheel (or C) to Headbutt, and combine Spacebar + Right Click (RMB) mid-air for a flying Drop Kick!',
    keys: ['LMB Tap (Punch)', 'RMB Click (Kick)', 'MMB / Wheel / C (Headbutt)', 'Space + RMB (Drop Kick)'],
    practiceLabelVi: 'Thử Combo Cận Chiến',
    practiceLabelEn: 'Test Combat Combos',
    feedbackVi: 'Combo đấm + đá bay chuẩn xác — Dizzy +45!',
    feedbackEn: 'Punch + Drop Kick combo landed — Dizzy +45!',
  },
  {
    id: 'grab_carry',
    titleVi: '3. Túm, Leo Trèo, Ném & Thả Vũ Khí',
    titleEn: '3. Grab, Climb, Throw & Drop Weapon',
    descVi: 'Giữ Chuột trái (Hold LMB ≥0.15s) để Túm đối thủ/vật phẩm (thả LMB để buông). Khi đang Giữ LMB: nhấn Spacebar để Leo trèo (Climb), hoặc nhấp Chuột phải (Hold LMB + RMB) để Ném (Throw). Nhấn F để Thả vũ khí!',
    descEn: 'Hold Left Click (Hold LMB ≥0.15s) to Grab rivals or items (release LMB to let go). While holding LMB: press Spacebar to Climb ledges, or Right Click (Hold LMB + RMB) to Throw. Press F to Drop Weapon!',
    keys: ['Hold LMB (Grab)', 'Hold LMB + Space (Climb)', 'Hold LMB + RMB (Throw)', 'F (Drop Weapon)'],
    practiceLabelVi: 'Thử Túm, Leo & Ném',
    practiceLabelEn: 'Test Grab, Climb & Throw',
    feedbackVi: 'Đã gắn khớp Grab & sẵn sàng leo/ném!',
    feedbackEn: 'Grab, Climb & Throw combos locked!',
  },
  {
    id: 'weapons_ghost',
    titleVi: '4. Chiêu Đặc Biệt, Biểu Cảm & Ghost',
    titleEn: '4. Special Skill, Emotes & Ghost',
    descVi: 'Nhấn R tung Chiêu đặc biệt của thú, nhấn V hoặc Tab để mở vòng Biểu cảm (chọn 1–6), nhấp Spacebar liên tục để giãy thoát (Mash) và nhấn Spacebar để phá rối khi thành Ghost.',
    descEn: 'Press R for your Signature Skill, press V or Tab to open the Emote Wheel (1–6 to trigger), Mash Spacebar to escape grabs, and press Spacebar to haunt rivals as a Ghost.',
    keys: ['R (Skill)', 'V / Tab (Emote)', 'Space (Mash / Haunt)'],
    practiceLabelVi: 'Thử Chiêu & Biểu Cảm',
    practiceLabelEn: 'Test Skill & Emotes',
    feedbackVi: 'Sẵn sàng vào đấu trường Bonkimals!',
    feedbackEn: 'Ready for the Bonkimals arena!',
  },
  {
    id: 'arena_chaos',
    titleVi: '5. Sàn Đấu, Thẻ Rối & Môi Trường',
    titleEn: '5. Arena Maps, Chaos Cards & Environment',
    descVi: 'Tùy chọn bản đồ và kích thước sàn đấu trong phòng chờ. Trận đấu có thẻ Rối (Chaos Card) ngẫu nhiên thay đổi quy tắc, hiệu ứng môi trường hoặc cấp béquip. Theo dõi bảng chỉ số và màn hình thoát circulator để biết trạng thái.',
    descEn: 'Choose map and arena size in the lobby. Matches feature random Chaos Cards that change rules, environment effects, or power-ups. Watch the scoreboard and exit-circulator screen for status.',
    keys: ['Lobby Map Picker', 'Arena Size Toggle', 'Chaos Card Banner'],
    practiceLabelVi: 'Thử Thẻ Rối',
    practiceLabelEn: 'Test Chaos Cards',
    feedbackVi: 'Sẵn sàng đối phó mọi sàn đấu!',
    feedbackEn: 'Ready for any arena!',
  },
  {
    id: 'settings_remap',
    titleVi: '6. Cài đặt, Nhóm Phím & Vùng Chết Tay Cầm',
    titleEn: '6. Settings, Keymap & Gamepad Deadzone',
    descVi: 'Tạm dừng (ESC) để vào Cài đặt: điều chỉnh Đồ hoạ, Độ nhạy camera, Chế độ cao tương phản, Nhóm phím và Vùng chết tay cầm. Lưu ưu tiên vào trình duyệt.',
    descEn: 'Pause (ESC) to open Settings: adjust Graphics, Camera Sensitivity, High Contrast, Keymap and Gamepad Deadzone. Preferences saved to browser.',
    keys: ['ESC (Settings)', 'Slider / Toggle', 'Remap Dialog'],
    practiceLabelVi: 'Thử Cài đặt',
    practiceLabelEn: 'Test Settings',
    feedbackVi: 'Tùy chỉnh xong — tiến vào đấu trường!',
    feedbackEn: 'Settings tuned — enter the arena!',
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
  return Math.min(TUTORIAL_STEPS.length - 1, Math.floor(elapsed / 7));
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
              label={`${idx + 1}/${TUTORIAL_STEPS.length}`}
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
