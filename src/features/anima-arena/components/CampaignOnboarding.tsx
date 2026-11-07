import { Button } from '@mui/material';
import { beastInventoryService } from '../services/beastInventoryService';

const TASKS = [
  { id: 'team' as const, label: 'Xếp 3 thú', gold: 200, place: 'roster' as const },
  { id: 'clear' as const, label: 'Thắng ải 1', gold: 300, place: 'map' as const },
  { id: 'summon' as const, label: 'Triệu hồi', gold: 200, place: 'summon' as const },
];

export function nextWayTask() {
  for (const task of TASKS) {
    const state = beastInventoryService.wayQuestState(task.id);
    if (state !== 'done') return { ...task, state };
  }
  return null;
}

export function HabitatNextStep({
  onGo,
  onClaimed,
}: {
  onGo: (place: 'roster' | 'map' | 'summon') => void;
  onClaimed: () => void;
}) {
  const task = nextWayTask();
  if (!task) return null;
  const ready = task.state === 'ready';
  return (
    <Button
      size="small"
      onClick={() => {
        if (ready) {
          beastInventoryService.claimWayQuest(task.id);
          onClaimed();
          return;
        }
        onGo(task.place);
      }}
      sx={{
        position: 'absolute',
        left: 12,
        top: 72,
        zIndex: 40,
        textTransform: 'none',
        fontWeight: 900,
        color: '#0f172a',
        bgcolor: ready ? '#fde047' : '#f8fafc',
        '&:hover': { bgcolor: '#fef9c3' },
      }}
    >
      {ready ? `Nhận ${task.gold} vàng · ${task.label}` : task.label}
    </Button>
  );
}
