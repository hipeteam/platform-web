import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  IconButton,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Favorite as HeartIcon,
  Add as AddIcon,
  Launch as LaunchIcon,
  QrCode2 as QrIcon,
} from '@mui/icons-material';
import { ShareExperienceModal } from './ShareExperienceModal';
import {
  LoveExperienceSummary,
  createLoveExperience,
} from '@/services/loveLabApi';

interface ConfessionBuilderProps {
  experiences: LoveExperienceSummary[];
  onRefresh: () => void;
}

export function ConfessionBuilder({ experiences, onRefresh }: ConfessionBuilderProps) {
  const [openModal, setOpenModal] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [question, setQuestion] = useState('Will you be my Valentine?');
  const [message, setMessage] = useState('Every second spent with you is a memory I treasure forever...');
  const [yesText, setYesText] = useState('YES! A thousand times YES ❤️');
  const [noBehavior, setNoBehavior] = useState<'dodge' | 'shrink' | 'runaway'>('dodge');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [shareTargetExp, setShareTargetExp] = useState<LoveExperienceSummary | null>(null);

  const handleCreate = async () => {
    if (!recipientName.trim()) return;
    await createLoveExperience({
      type: 'confession',
      title: `Confession for ${recipientName}`,
      recipient_name: recipientName.trim(),
      content_config: {
        question,
        message,
        yes_text: yesText,
        no_button_behavior: noBehavior,
      },
    });
    setOpenModal(false);
    setRecipientName('');
    onRefresh();
  };

  const copyShareLink = (slug: string) => {
    const fullUrl = `${window.location.origin}/love-lab/view/${slug}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(slug);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#f43f5e' }}>
            💌 Love Confession & Proposal Builder
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Create an interactive confession link with runaway NO button and celebration fireworks.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenModal(true)}
          sx={{
            background: 'linear-gradient(135deg, #e11d48, #ec4899)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
          }}
        >
          New Confession
        </Button>
      </Box>

      {/* Grid of experiences */}
      <Grid container spacing={2.5}>
        {experiences.map((exp) => (
          <Grid item xs={12} md={6} key={exp.id}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(244, 114, 182, 0.2)',
                position: 'relative',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Chip
                  size="small"
                  label={exp.status.toUpperCase()}
                  color={exp.status === 'published' ? 'success' : 'default'}
                  sx={{ fontSize: '0.75rem', fontWeight: 600 }}
                />
                {exp.accepted_at && (
                  <Chip
                    size="small"
                    icon={<HeartIcon sx={{ fontSize: 14 }} />}
                    label="Said YES! ❤️"
                    sx={{ bgcolor: 'rgba(236, 72, 153, 0.2)', color: '#ec4899', fontWeight: 600 }}
                  />
                )}
              </Box>

              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                To: {exp.recipient_name}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                Views: {exp.view_count} • Created: {new Date(exp.created_at).toLocaleDateString()}
              </Typography>

              {/* Share link snippet */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 1.2,
                  bgcolor: 'rgba(0, 0, 0, 0.25)',
                  borderRadius: 2,
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  mb: 2,
                }}
              >
                <Typography variant="caption" sx={{ flexGrow: 1, color: '#f472b6', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  /love-lab/view/{exp.slug}
                </Typography>
                <IconButton size="small" onClick={() => copyShareLink(exp.slug)} sx={{ color: '#f472b6' }}>
                  <CopyIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<QrIcon />}
                  onClick={() => setShareTargetExp(exp)}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #f43f5e, #ec4899)',
                    '&:hover': { background: 'linear-gradient(135deg, #e11d48, #db2777)' },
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
                  sx={{ textTransform: 'none', borderRadius: 2, borderColor: 'rgba(244, 114, 182, 0.4)', color: '#f472b6' }}
                >
                  Xem trước
                </Button>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Creation Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#f43f5e' }}>Create Proposal / Confession</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <TextField
            label="Recipient Name"
            placeholder="e.g. My Princess / Sweetheart"
            fullWidth
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
          <TextField
            label="Proposal Question"
            fullWidth
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <TextField
            label="Tender Message"
            multiline
            rows={3}
            fullWidth
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <TextField
            label="Button YES Message"
            fullWidth
            value={yesText}
            onChange={(e) => setYesText(e.target.value)}
          />
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
              Behavior when hovering or tapping NO:
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {(['dodge', 'runaway', 'shrink'] as const).map((mode) => (
                <Chip
                  key={mode}
                  label={mode.toUpperCase()}
                  clickable
                  color={noBehavior === mode ? 'primary' : 'default'}
                  onClick={() => setNoBehavior(mode)}
                />
              ))}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOpenModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!recipientName.trim()}
            onClick={handleCreate}
            sx={{ background: 'linear-gradient(135deg, #e11d48, #ec4899)' }}
          >
            Create & Generate Link
          </Button>
        </DialogActions>
      </Dialog>

      <ShareExperienceModal
        open={Boolean(shareTargetExp)}
        onClose={() => setShareTargetExp(null)}
        experience={shareTargetExp}
      />

      <Snackbar
        open={Boolean(copiedSlug)}
        autoHideDuration={3000}
        onClose={() => setCopiedSlug(null)}
        message="Secret link copied to clipboard!"
      />
    </Box>
  );
}
