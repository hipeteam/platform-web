import { useEffect, useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import {
  onSaveConflict,
  resolveSaveConflict,
  type SaveConflict,
} from '@/features/anima-arena/services/animaCloudSync';

export function AccountSaveConflictDialog() {
  const [conflict, setConflict] = useState<SaveConflict | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => onSaveConflict(setConflict), []);

  const choose = async (choice: 'account' | 'device') => {
    setBusy(true);
    try {
      await resolveSaveConflict(choice);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(conflict)} aria-labelledby="save-conflict-title">
      <DialogTitle id="save-conflict-title">Tài khoản đã có tiến trình</DialogTitle>
      <DialogContent>
        <Typography variant="body2">
          Máy này đang có một bản chơi guest, và tài khoản cũng đã có thú, vàng và kim cương trên máy chủ.
          Chọn bản sẽ thành tiến trình của tài khoản. Tên và kho chỉ đổi sau khi chọn.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button disabled={busy} onClick={() => void choose('device')}>
          Giữ máy này
        </Button>
        <Button disabled={busy} variant="contained" onClick={() => void choose('account')}>
          Dùng tài khoản
        </Button>
      </DialogActions>
    </Dialog>
  );
}
