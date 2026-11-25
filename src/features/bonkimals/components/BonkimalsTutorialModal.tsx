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
    titleVi: '1. Di chuyển, Nước Rút, Nhảy & Lăn Né',
    titleEn: '1. Move, Sprint, Jump & Roll',
    descVi: 'Dùng WASD (hoặc phím mũi tên) để di chuyển thú bông vật lý 3D. Giữ Shift để chạy nước rút, nhấn Space để nhảy vượt đòn, và nhấn Cuộn chuột / L (hoặc Shift + L) để Húc đầu hoặc Lăn né!',
    descEn: 'Use WASD (or Arrow keys) to move your 3D physics plushie. Hold Shift to sprint, press Space to jump, and press Scroll Wheel / L to Headbutt or Commando Roll!',
    keys: ['WASD', 'Shift (Nước rút)', 'Space (Nhảy)', 'Cuộn chuột / L (Húc / Lăn né)'],
    practiceLabelVi: 'Thử Chạy & Lăn Né',
    practiceLabelEn: 'Test Sprint & Roll',
    feedbackVi: 'Đã khớp động tác chạy + nhảy 3D!',
    feedbackEn: '3D Move & Jump synced!',
  },
  {
    id: 'combat_ko',
    titleVi: '2. Đấm, Gồng Đấm Mạnh & Phi Thân Đá Bay (Dropkick)',
    titleEn: '2. Punch, Charged Heavy & Flying Dropkick',
    descVi: 'Nhấn Chuột trái / J để đấm liên hoàn, hoặc giữ để gồng đấm nặng gây choáng (KO). Nhảy lên rồi nhấn Chuột phải / K (Space + RMB / K) để tung cú Phi thân đá bay hất văng đối thủ ra mép sàn!',
    descEn: 'Tap Left Click / J to punch, or hold for a heavy knockout blow. Jump and hit Right Click / K (Space + RMB / K) for a flying Dropkick that launches rivals toward the edge!',
    keys: ['LMB / J (Đấm)', 'Giữ LMB / J (Đấm mạnh)', 'Space + RMB / K (Phi thân đá bay)'],
    practiceLabelVi: 'Thử Combo Đấm & Đá Bay',
    practiceLabelEn: 'Test Punch & Dropkick',
    feedbackVi: 'Combo đấm + đá bay chuẩn xác — Đối thủ đã choáng!',
    feedbackEn: 'Punch + Dropkick landed — Rival stunned!',
  },
  {
    id: 'grab_carry',
    titleVi: '3. Túm, Nhấc Bổng, Ném Khỏi Mép Sàn & Leo Mép',
    titleEn: '3. Grab, Carry, Toss Off Edge & Ledge Climb',
    descVi: 'Khi đối thủ bị đánh ngất, giữ Chuột phải / E để túm và nhấc bổng họ lên, chạy ra mép võ đài rồi thả để ném văng khỏi sàn! Nếu bạn bị đẩy trượt mép sàn, hãy giữ Túm + nhấn Space để bám mép và leo ngược lên!',
    descEn: 'When a rival is knocked out, hold Right Click / E to grab and hoist them, run to the rim and release to toss them out! Knocked off the edge? Hold Grab + press Space to grab the ledge and climb back up!',
    keys: ['Giữ RMB / E (Túm & Ném)', 'Túm + Space (Leo mép sàn)', 'F (Thả vũ khí)'],
    practiceLabelVi: 'Thử Túm, Ném & Leo Mép',
    practiceLabelEn: 'Test Grab, Toss & Climb',
    feedbackVi: 'Đã làm chủ kỹ năng túm ném & leo mép võ đài!',
    feedbackEn: 'Grab, toss & ledge climb mastered!',
  },
  {
    id: 'weapons_arenas',
    titleVi: '4. Vũ Khí Vật Lý, 4 Võ Đài & Đua 3 Vương Miện',
    titleEn: '4. Physics Weapons, 4 Arenas & First to 3 Crowns',
    descVi: 'Nhặt chảo, búa đồ chơi, gậy kẹo, bom hẹn giờ hay súng đóng băng rơi trên sàn. Cẩn thận hơi nước (Bàn Điểm Tâm), băng trơn & nước dâng (Tảng Băng Trôi), sóng nghiêng (Bồn Vịt) và đệm nhún (Võ Đài Đệm Nhún). Ai giành 3 Vương Miện trước sẽ lên bục vô địch!',
    descEn: 'Pick up frying pans, toy hammers, bombs, or freeze rays on deck. Watch out for steam bursts (Dimsum Table), slippery ice & rising water (Ice Breaker), rocking waves (Ducky Typhoon), and bouncy pads (Bouncy Ring). First to 3 Crowns takes the podium!',
    keys: ['Đua 3 👑 Vương Miện', '4 Võ Đài Vật Lý', 'Tử Chiến 30s cuối'],
    practiceLabelVi: 'Hiểu Luật Last Stand',
    practiceLabelEn: 'Got Last Stand Rules',
    feedbackVi: 'Sẵn sàng tranh 3 Vương Miện!',
    feedbackEn: 'Ready to claim 3 Crowns!',
  },
  {
    id: 'mash_ghost_settings',
    titleVi: '5. Giãy Tỉnh, Ném Phá Rối (Ghost) & Cài Đặt',
    titleEn: '5. Mash to Wake Up, Ghost Haunt & Settings',
    descVi: 'Khi bị đánh ngất hoặc bị túm, nháy liên tục Space để tỉnh dậy nhanh hơn. Nếu bị rơi khỏi sàn, bạn vẫn có thể bay ở dạng Ghost và nhấn Space để ném vật phá rối! Nhấn ESC bất kỳ lúc nào để đổi phím hoặc chỉnh đồ họa.',
    descEn: 'When knocked out or grabbed, mash Space rapidly to wake up faster. Eliminated? Fly around as a Ghost and press Space to toss hazards at survivors! Press ESC anytime to remap keys or adjust graphics.',
    keys: ['Nháy Space (Giãy tỉnh)', 'Ghost + Space (Phá rối)', 'ESC (Cài đặt & Đổi phím)'],
    practiceLabelVi: 'Sẵn Sàng Vào Trận',
    practiceLabelEn: 'Ready to Brawl',
    feedbackVi: 'Hoàn tất hướng dẫn — chiến thôi!',
    feedbackEn: 'Tutorial complete — time to brawl!',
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
  return Math.min(TUTORIAL_STEPS.length - 1, Math.floor(elapsed / 9));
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
            {vi ? 'Hướng Dẫn Điều Khiển Võ Đài' : 'Arena Controls Guide'}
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
