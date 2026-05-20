import { useState } from 'react';
import {
  Card,
  CardHeader,
  Typography,
  CardContent,
  TextField,
  Button,
  Box,
  Stack,
  Alert,
} from '@mui/material';
import { CloudUpload as CloudUploadIcon } from '@mui/icons-material';

export const UploadForm = () => {
  const [version, setVersion] = useState('');
  const [changelog, setChangelog] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [notice, setNotice] = useState('');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('Upload API is not connected yet. Use the backend version endpoints for release data.');
  };

  return (
    <Card variant="outlined">
      <CardHeader
        title={<Typography variant="h6">Upload New Version</Typography>}
      />
      <CardContent>
        <Box component="form" onSubmit={onSubmit}>
          <Stack spacing={3}>
            {notice && <Alert severity="info">{notice}</Alert>}
            <TextField
              label="Version Number"
              placeholder="e.g., 1.8.4"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Extension File"
              type="file"
              InputLabelProps={{ shrink: true }}
              fullWidth
              inputProps={{ accept: '.zip,.crx' }}
            />
            <TextField
              label="Changelog"
              placeholder="Enter changes for this version"
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              required
              fullWidth
              multiline
              rows={4}
            />
            <TextField
              label="Release Notes (Optional)"
              placeholder="Optional release notes"
              value={releaseNotes}
              onChange={(e) => setReleaseNotes(e.target.value)}
              fullWidth
              multiline
              rows={3}
            />
            <Box>
              <Button
                type="submit"
                variant="contained"
                size="large"
                startIcon={<CloudUploadIcon />}
              >
                Upload Version
              </Button>
            </Box>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
};
