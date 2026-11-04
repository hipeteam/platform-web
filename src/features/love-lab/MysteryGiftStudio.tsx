import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Add as AddIcon,
  Launch as LaunchIcon,
  QrCode2 as QrIcon,
} from '@mui/icons-material';
import { ShareExperienceModal } from './ShareExperienceModal';
import {
  LoveExperienceSummary,
  createLoveExperience,
} from '@/services/loveLabApi';

interface MysteryGiftStudioProps {
  experiences: LoveExperienceSummary[];
  onRefresh: () => void;
}

export function MysteryGiftStudio({ experiences, onRefresh }: MysteryGiftStudioProps) {
  const [openModal, setOpenModal] = useState(false);
  const [title, setTitle] = useState('A Sweet Surprise Inside');
  const [recipientName, setRecipientName] = useState('');
  const [giftSecret, setGiftSecret] = useState('A weekend trip together & infinite hugs! 🎟️✨');
  const [shareTargetExp, setShareTargetExp] = useState<LoveExperienceSummary | null>(null);

  const handleCreate = async () => {
    if (!recipientName.trim()) return;
    await createLoveExperience({
      type: 'mystery_gift',
      title: title.trim(),
      recipient_name: recipientName.trim(),
      content_config: {
        envelope_message: 'Open this secret gift box specially prepared for you...',
        revealed_gift: giftSecret,
      },
    });
    setOpenModal(false);
    onRefresh();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#f59e0b' }}>
            🎁 Mystery Gift & Surprise Box
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Interactive gift boxes with animated unboxing and multi-step envelope reveals.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenModal(true)}
          sx={{
            background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
          }}
        >
          New Mystery Gift
        </Button>
      </Box>

      <Grid container spacing={2.5}>
        {experiences.map((exp) => (
          <Grid item xs={12} md={6} key={exp.id}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(245, 158, 11, 0.2)',
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                {exp.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                For {exp.recipient_name} • Views: {exp.view_count}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<QrIcon />}
                  onClick={() => setShareTargetExp(exp)}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
                    color: '#fff',
                  }}
                >
                  Chia sẻ & QR
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<LaunchIcon />}
                  component="a"
                  href={`/love-lab/view/${exp.slug}`}
                  target="_blank"
                  sx={{ textTransform: 'none', borderRadius: 2, borderColor: 'rgba(245, 158, 11, 0.4)', color: '#f59e0b' }}
                >
                  Xem trước
                </Button>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#f59e0b' }}>Create Mystery Gift Box</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <TextField
            label="Gift Title"
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextField
            label="Recipient Name"
            fullWidth
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
          <TextField
            label="Secret Gift Message / Voucher / Promise"
            multiline
            rows={3}
            fullWidth
            value={giftSecret}
            onChange={(e) => setGiftSecret(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOpenModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!recipientName.trim()}
            onClick={handleCreate}
            sx={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}
          >
            Create Gift Box
          </Button>
        </DialogActions>
      </Dialog>
      <ShareExperienceModal
        open={Boolean(shareTargetExp)}
        onClose={() => setShareTargetExp(null)}
        experience={shareTargetExp}
      />
    </Box>
  );
}
