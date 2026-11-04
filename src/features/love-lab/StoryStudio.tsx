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

interface StoryStudioProps {
  experiences: LoveExperienceSummary[];
  onRefresh: () => void;
}

export function StoryStudio({ experiences, onRefresh }: StoryStudioProps) {
  const [openModal, setOpenModal] = useState(false);
  const [title, setTitle] = useState('Our Journey of Love');
  const [recipientName, setRecipientName] = useState('');
  const [relationshipDate, setRelationshipDate] = useState('2024-02-14');
  const [shareTargetExp, setShareTargetExp] = useState<LoveExperienceSummary | null>(null);

  const handleCreate = async () => {
    if (!recipientName.trim()) return;
    await createLoveExperience({
      type: 'love_page',
      title: title.trim(),
      recipient_name: recipientName.trim(),
      content_config: {
        anniversary_date: relationshipDate,
        sections: [
          {
            id: 'sec-1',
            type: 'hero',
            title: title,
            content: `A website dedicated to every smile and promise shared with ${recipientName}.`,
          },
          {
            id: 'sec-2',
            type: 'counter',
            title: 'Days of Loving You',
            content: 'Counting every single heartbeat together.',
          },
          {
            id: 'sec-3',
            type: 'love_letter',
            title: 'To My One and Only',
            content: 'From the first day we met, my world became infinitely brighter and warmer...',
          },
        ],
      },
    });
    setOpenModal(false);
    onRefresh();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#ec4899' }}>
            📖 Love Page & Memory Story Studio
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Build multi-section romance pages: Relationship counters, photo milestones & letters.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenModal(true)}
          sx={{
            background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
            borderRadius: 3,
            textTransform: 'none',
            fontWeight: 600,
          }}
        >
          New Love Page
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
                border: '1px solid rgba(236, 72, 153, 0.2)',
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                {exp.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                For {exp.recipient_name} • Views: {exp.view_count}
              </Typography>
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
                    background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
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
                  sx={{ textTransform: 'none', borderRadius: 2, borderColor: 'rgba(236, 72, 153, 0.4)', color: '#ec4899' }}
                >
                  Xem trước
                </Button>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#ec4899' }}>Create Love Story Page</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <TextField
            label="Page Title"
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextField
            label="Beloved's Name"
            fullWidth
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
          <TextField
            label="Relationship Anniversary Date"
            type="date"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={relationshipDate}
            onChange={(e) => setRelationshipDate(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOpenModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!recipientName.trim()}
            onClick={handleCreate}
            sx={{ background: 'linear-gradient(135deg, #ec4899, #8b5cf6)' }}
          >
            Publish Story Page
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
