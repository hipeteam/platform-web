import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControl, FormControlLabel, FormLabel, IconButton, InputLabel,
  MenuItem, Paper, Radio, RadioGroup, Select, Stack, Switch, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import {
  Close as CloseIcon, InfoOutlined as InfoIcon, MoreVert as MoreVertIcon,
  Refresh as RefreshIcon, SaveOutlined as SaveIcon, Search as SearchIcon,
  Settings as SettingsIcon, StarBorder as StarIcon,
} from '@mui/icons-material';
import { appPrefix, slug, usePlayground } from './playground-context';
import { PlaygroundPageCard } from './playground-page-card';
export function AutomationNotificationsPage() {
  return (
    <PlaygroundPageCard title="Notifications" testId="notifications-page">
      {['Invitation sent to qa.reviewer@example.com', 'Approval waiting for review', 'Regression Suite Setup published'].map((message, index) => (
        <Alert key={message} severity={index === 1 ? 'warning' : 'info'} data-testid={`notification-${index + 1}`}>{message}</Alert>
      ))}
    </PlaygroundPageCard>
  );
}

export function AutomationSystemPage() {
  return (
    <PlaygroundPageCard title="System" testId="system-page">
      <Button component={RouterLink} to={`${appPrefix}/system/users`} variant="outlined" data-testid="system-users-link">Users</Button>
      <Button component={RouterLink} to={`${appPrefix}/system/settings`} variant="outlined" data-testid="system-settings-link">Settings</Button>
    </PlaygroundPageCard>
  );
}

export function AutomationReportsPage() {
  return (
    <PlaygroundPageCard title="Reports" testId="reports-page">
      <Typography>Business report summaries for the protected demo workflow.</Typography>
      <TableContainer component={Paper}>
        <Table aria-label="Reports table" data-testid="reports-table">
          <TableHead><TableRow><TableCell>Report</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
          <TableBody>
            <TableRow><TableCell>Approval Cycle Time</TableCell><TableCell>Ready</TableCell></TableRow>
            <TableRow><TableCell>File Publishing Summary</TableCell><TableCell>Ready</TableCell></TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </PlaygroundPageCard>
  );
}

export function AutomationPublicFilesPage() {
  return (
    <PlaygroundPageCard title="Public Files" testId="public-files-page">
      <Typography>Public sample files for selector scans and reports. These files remain available without demo login.</Typography>
      <TableContainer component={Paper}>
        <Table aria-label="Public files table" data-testid="public-files-table">
          <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Type</TableCell></TableRow></TableHead>
          <TableBody>
            <TableRow><TableCell>public-guide.pdf</TableCell><TableCell>Guide</TableCell></TableRow>
            <TableRow><TableCell>sample-report.html</TableCell><TableCell>Report</TableCell></TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </PlaygroundPageCard>
  );
}

export function AutomationHelpPage() {
  return (
    <PlaygroundPageCard title="Help" testId="help-page">
      <Typography>Use the public pages for selector experiments. Use demo login only for protected business workflow pages under /app.</Typography>
      <Alert severity="info">Public pages include Backlog2Redmine, Demo Effects, forms, modal, icon buttons, public files, and this help page.</Alert>
    </PlaygroundPageCard>
  );
}

export function AutomationAuditLogsPage() {
  const { auditLogs } = usePlayground();
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('All');
  const filtered = auditLogs.filter((log) => {
    const matchesSearch = `${log.action} ${log.target}`.toLowerCase().includes(search.toLowerCase());
    const matchesAction = action === 'All' || log.action === action;
    return matchesSearch && matchesAction;
  });
  const actionOptions = ['All', ...Array.from(new Set(auditLogs.map((log) => log.action)))];
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="audit-logs-heading">Audit Logs</Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <TextField label="Search audit logs" value={search} onChange={(event) => setSearch(event.target.value)} InputProps={{ startAdornment: <SearchIcon fontSize="small" /> }} inputProps={{ 'data-testid': 'audit-log-search-input' }} />
        <FormControl sx={{ minWidth: 220 }}>
          <InputLabel id="audit-action-filter-label">Action</InputLabel>
          <Select labelId="audit-action-filter-label" label="Action" value={action} onChange={(event) => setAction(event.target.value)} inputProps={{ 'data-testid': 'audit-log-action-filter' }}>
            {actionOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>
      <TableContainer component={Paper}>
        <Table aria-label="Audit logs table" data-testid="audit-logs-table">
          <TableHead><TableRow><TableCell>Time</TableCell><TableCell>Action</TableCell><TableCell>Target</TableCell></TableRow></TableHead>
          <TableBody>
            {filtered.map((log) => (
              <TableRow key={log.id} data-testid={`audit-log-${slug(log.action)}-${slug(log.target)}`}>
                <TableCell>{log.time}</TableCell><TableCell>{log.action}</TableCell><TableCell>{log.target}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export function AutomationFormsPage() {
  const [projectName, setProjectName] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const submitForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!projectName.trim()) {
      setIsError(true);
      setMessage('Project Name is required');
      return;
    }
    setIsError(false);
    setMessage('Form submitted successfully');
  };
  return (
    <PlaygroundPageCard title="Forms" testId="forms-page">
      <Stack component="form" onSubmit={submitForm} spacing={2} sx={{ maxWidth: 640 }}>
        <TextField label="Project Name" value={projectName} onChange={(event) => setProjectName(event.target.value)} inputProps={{ 'data-testid': 'form-project-name-input' }} />
        <TextField label="Description" multiline minRows={3} inputProps={{ 'data-testid': 'form-description-textarea' }} />
        <FormControl>
          <InputLabel id="forms-priority-label">Priority</InputLabel>
          <Select labelId="forms-priority-label" label="Priority" defaultValue="Medium" inputProps={{ 'data-testid': 'form-priority-select' }}>
            <MenuItem value="High">High</MenuItem><MenuItem value="Medium">Medium</MenuItem><MenuItem value="Low">Low</MenuItem>
          </Select>
        </FormControl>
        <FormControl>
          <FormLabel id="forms-test-type-label">Test Type</FormLabel>
          <RadioGroup row aria-labelledby="forms-test-type-label" name="test-type" defaultValue="Regression" data-testid="forms-test-type-radio-group">
            <FormControlLabel value="Smoke" control={<Radio />} label="Smoke" />
            <FormControlLabel value="Regression" control={<Radio />} label="Regression" />
            <FormControlLabel value="E2E" control={<Radio />} label="E2E" />
          </RadioGroup>
        </FormControl>
        <FormControlLabel control={<Checkbox data-testid="forms-enable-notifications-checkbox" />} label="Enable notifications" />
        <Button type="submit" variant="contained" data-testid="form-submit-button">Submit</Button>
        <Box data-testid={isError ? 'form-project-name-error' : 'form-success-message'} aria-live="polite">{message && <Alert severity={isError ? 'error' : 'success'}>{message}</Alert>}</Box>
      </Stack>
    </PlaygroundPageCard>
  );
}

export function AutomationModalPage() {
  const [open, setOpen] = useState(false);
  return (
    <Box sx={{ display: 'grid', gap: 2, justifyItems: 'start' }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }}>Modal</Typography>
      <Button variant="contained" onClick={() => setOpen(true)} data-testid="open-invitation-modal-button">Open Invitation Modal</Button>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="invitation-modal-title">
        <DialogTitle id="invitation-modal-title">
          Invite User
          <IconButton aria-label="Close invitation modal" onClick={() => setOpen(false)} sx={{ position: 'absolute', right: 8, top: 8 }} data-testid="modal-close-button"><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2, minWidth: 360 }}>
          <TextField label="Email" defaultValue="qa.reviewer@example.com" inputProps={{ 'data-testid': 'modal-email-input' }} />
          <FormControl>
            <InputLabel id="modal-role-label">Role</InputLabel>
            <Select labelId="modal-role-label" label="Role" defaultValue="Reviewer" inputProps={{ 'data-testid': 'modal-role-select' }}>
              <MenuItem value="Reviewer">Reviewer</MenuItem><MenuItem value="Editor">Editor</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} data-testid="modal-cancel-button">Cancel</Button>
          <Button variant="contained" data-testid="modal-send-button">Send Invitation</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export function AutomationIconButtonsPage() {
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="icon-buttons-heading">Icon Buttons</Typography>
      <TableContainer component={Paper}>
        <Table aria-label="Icon button selector confidence examples" data-testid="icon-buttons-table">
          <TableHead><TableRow><TableCell>Confidence</TableCell><TableCell>Example</TableCell><TableCell>Button</TableCell></TableRow></TableHead>
          <TableBody>
            <TableRow><TableCell>Good</TableCell><TableCell>Uses data-testid</TableCell><TableCell><IconButton aria-label="Save favorite report" data-testid="good-icon-testid-button"><StarIcon /></IconButton></TableCell></TableRow>
            <TableRow><TableCell>Good</TableCell><TableCell>Uses aria-label</TableCell><TableCell><IconButton aria-label="Refresh report" data-testid="good-icon-aria-button"><RefreshIcon /></IconButton></TableCell></TableRow>
            <TableRow><TableCell>Medium</TableCell><TableCell>Uses title</TableCell><TableCell><IconButton title="More information" data-testid="medium-icon-title-button"><InfoIcon /></IconButton></TableCell></TableRow>
            <TableRow><TableCell>Bad</TableCell><TableCell>No text, aria-label, or data-testid</TableCell><TableCell>{/* This intentionally ambiguous element is used to test low-confidence selector detection. */}<IconButton data-testid="intentionally-bad-icon-button"><MoreVertIcon /></IconButton></TableCell></TableRow>
            <TableRow><TableCell>Bad</TableCell><TableCell>Truly unlabeled icon-only button</TableCell><TableCell>{/* This intentionally ambiguous element is used to test low-confidence selector detection. */}<IconButton><MoreVertIcon /></IconButton></TableCell></TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      {/* This intentionally ambiguous element is used to test low-confidence selector detection. */}
      <Stack direction="row" spacing={1}><Button variant="outlined">Duplicate Action</Button><Button variant="outlined">Duplicate Action</Button></Stack>
    </Box>
  );
}

export function AutomationSettingsPage() {
  const [message, setMessage] = useState('');
  return (
    <PlaygroundPageCard title="Settings" testId="settings-page">
      <FormControlLabel control={<Switch defaultChecked data-testid="settings-auto-save-switch" />} label="Enable auto save" />
      <FormControlLabel control={<Switch data-testid="settings-selector-review-switch" />} label="Require selector review" />
      <FormControlLabel control={<Switch defaultChecked data-testid="settings-draft-generation-switch" />} label="Enable local draft generation" />
      <Stack direction="row" spacing={1}>
        <Button variant="contained" startIcon={<SaveIcon />} onClick={() => setMessage('Settings saved successfully')} data-testid="settings-save-button">Save Settings</Button>
        <Button variant="outlined" startIcon={<SettingsIcon />} onClick={() => setMessage('Settings reset successfully')} data-testid="settings-reset-button">Reset</Button>
      </Stack>
      <Box data-testid="settings-message" aria-live="polite">{message && <Alert severity="success">{message}</Alert>}</Box>
    </PlaygroundPageCard>
  );
}

export function AutomationTestReportGuidePage() {
  return (
    <PlaygroundPageCard title="Test Report Guide" testId="test-report-guide-page">
      <Typography>Run <strong>npm run test:e2e</strong> from <strong>platform-frontend</strong> to generate a local Playwright HTML report.</Typography>
      <Typography>Open it with <strong>npm run test:e2e:report</strong>. Screenshots, videos, and traces are local artifacts used to debug failed selectors and timing.</Typography>
      <Typography>Allure is intentionally optional for this playground; add <strong>allure-playwright</strong> only when the team wants a richer local report.</Typography>
      <Divider />
      <Stack component="ol" spacing={0.5} sx={{ m: 0, pl: 3 }} data-testid="test-report-guide-flow-list">
        <li>Bulk scan static routes with <strong>examples/automation-playground/routes.csv</strong>.</li>
        <li>Guided scan only the invite modal, approval confirm modal, file action state, and validation error state.</li>
        <li>Import testcase CSVs, generate drafts, run Playwright, then review the HTML report.</li>
      </Stack>
    </PlaygroundPageCard>
  );
}

