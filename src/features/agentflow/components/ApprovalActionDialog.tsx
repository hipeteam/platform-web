import { useEffect, useState } from 'react';
import {
  Button,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material';
import { ResponsiveDialog } from '@/components/ui';
import type { AgentFlowApproval } from '../types';

interface ApprovalActionDialogProps {
  open: boolean;
  approval: AgentFlowApproval | null;
  onClose: () => void;
  onConfirm: (status: 'approved' | 'rejected', note?: string) => void;
  loading?: boolean;
}

export function ApprovalActionDialog({
  open,
  approval,
  onClose,
  onConfirm,
  loading,
}: ApprovalActionDialogProps) {
  const [status, setStatus] = useState<'approved' | 'rejected'>('approved');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setStatus('approved');
      setNote('');
    }
  }, [open, approval?.id]);

  if (!approval) return null;

  const handleConfirm = () => {
    onConfirm(status, note.trim() || undefined);
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title="Duyệt yêu cầu"
      maxWidth="md"
      disableClose={Boolean(loading)}
      actions={
        <>
          <Button onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="contained"
            color={status === 'approved' ? 'success' : 'error'}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? 'Đang xử lý...' : status === 'approved' ? 'Phê duyệt' : 'Từ chối'}
          </Button>
        </>
      }
    >
      <Typography variant="body2" color="text.secondary" paragraph>
        Step: <strong>{approval.step_id}</strong> - Hành động:{' '}
        <strong>{approval.action}</strong>
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Mức độ rủi ro: <strong>{approval.risk_level}</strong>
      </Typography>

      <FormControl component="fieldset" sx={{ mt: 2, mb: 1 }}>
        <FormLabel component="legend">Quyết định</FormLabel>
        <RadioGroup
          value={status}
          onChange={(e) => setStatus(e.target.value as 'approved' | 'rejected')}
          row
        >
          <FormControlLabel value="approved" control={<Radio />} label="Phê duyệt" />
          <FormControlLabel value="rejected" control={<Radio />} label="Từ chối" />
        </RadioGroup>
      </FormControl>

      <TextField
        label="Ghi chú (tùy chọn)"
        multiline
        rows={3}
        fullWidth
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Lý do phê duyệt/từ chối..."
      />
    </ResponsiveDialog>
  );
}
