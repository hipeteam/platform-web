import { FormEvent, useMemo, useState } from 'react';
import { Link as RouterLink, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Grid,
  IconButton,
  InputLabel,
  Link,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  Close as CloseIcon,
  DeleteOutline as DeleteIcon,
  EditOutlined as EditIcon,
  InfoOutlined as InfoIcon,
  MoreVert as MoreVertIcon,
  Refresh as RefreshIcon,
  SaveOutlined as SaveIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
  StarBorder as StarIcon,
  UploadFile as UploadFileIcon,
} from '@mui/icons-material';

type PlaygroundUser = {
  id: string;
  name: string;
  email: string;
  status: 'Active' | 'Invited' | 'Suspended';
};

const users: PlaygroundUser[] = [
  { id: 'u001', name: 'Alice Tanaka', email: 'alice@example.com', status: 'Active' },
  { id: 'u002', name: 'Bob Sato', email: 'bob@example.com', status: 'Invited' },
  { id: 'u003', name: 'Charlie Suzuki', email: 'charlie@example.com', status: 'Suspended' },
];

const playgroundNav = [
  { path: '/automation-playground/login', label: 'Login', testId: 'playground-nav-login' },
  { path: '/automation-playground/dashboard', label: 'Dashboard', testId: 'playground-nav-dashboard' },
  { path: '/automation-playground/users', label: 'Users', testId: 'playground-nav-users' },
  { path: '/automation-playground/forms', label: 'Forms', testId: 'playground-nav-forms' },
  { path: '/automation-playground/table', label: 'Table', testId: 'playground-nav-table' },
  { path: '/automation-playground/modal', label: 'Modal', testId: 'playground-nav-modal' },
  { path: '/automation-playground/icon-buttons', label: 'Icon Buttons', testId: 'playground-nav-icon-buttons' },
  { path: '/automation-playground/settings', label: 'Settings', testId: 'playground-nav-settings' },
];

export function AutomationPlaygroundLayout() {
  return (
    <Box sx={{ display: 'grid', gap: 3 }} data-testid="automation-playground-shell">
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>
          Automation Playground
        </Typography>
        <Typography color="text.secondary">
          Stable demo screens for Sheet2Playwright scanning, selector mapping, CSV import, and draft generation.
        </Typography>
      </Box>

      <Paper
        component="nav"
        aria-label="Automation playground navigation"
        sx={{ p: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}
      >
        {playgroundNav.map((item) => (
          <Button
            key={item.path}
            component={RouterLink}
            to={item.path}
            variant="outlined"
            size="small"
            data-testid={item.testId}
          >
            {item.label}
          </Button>
        ))}
      </Paper>

      <Outlet />
    </Box>
  );
}

export function AutomationPlaygroundIndex() {
  return <Navigate to="/automation-playground/dashboard" replace />;
}

export function AutomationLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submitLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (email === 'user@example.com' && password === 'Password123') {
      setError('');
      navigate('/automation-playground/dashboard');
      return;
    }
    setError('Invalid email or password');
  };

  return (
    <Card>
      <CardContent>
        <Stack component="form" onSubmit={submitLogin} spacing={2} sx={{ maxWidth: 440 }}>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Playground Login
          </Typography>
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            inputProps={{ 'data-testid': 'email-input' }}
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            inputProps={{ 'data-testid': 'password-input' }}
          />
          <FormControlLabel
            control={<Checkbox inputProps={{ 'data-testid': 'remember-me-checkbox' }} />}
            label="Remember me"
          />
          <Button type="submit" variant="contained" data-testid="login-button">
            Login
          </Button>
          <Box data-testid="login-error" aria-live="polite">
            {error && <Alert severity="error">{error}</Alert>}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function AutomationDashboardPage() {
  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="dashboard-heading">
          Automation Playground Dashboard
        </Typography>
        <Typography color="text.secondary">Welcome back, Demo Operator. Your stable test workspace is ready.</Typography>
      </Box>
      <Grid container spacing={2}>
        {[
          ['Total Users', '3'],
          ['Pending Invitations', '1'],
          ['Active Tests', '8'],
        ].map(([label, value]) => (
          <Grid item xs={12} md={4} key={label}>
            <Card>
              <CardContent>
                <Typography color="text.secondary">{label}</Typography>
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  {value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <Button component={RouterLink} to="/automation-playground/users" variant="contained" data-testid="users-link">
          Go to Users
        </Button>
        <Button component={RouterLink} to="/automation-playground/forms" variant="outlined" data-testid="forms-link">
          Go to Forms
        </Button>
        <Button component={RouterLink} to="/automation-playground/settings" variant="outlined" data-testid="settings-link">
          Go to Settings
        </Button>
      </Stack>
    </Box>
  );
}

export function AutomationUsersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const matchesSearch = `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = status === 'all' || user.status === status;
        return matchesSearch && matchesStatus;
      }),
    [search, status],
  );

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="users-heading">
        Users
      </Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
        <TextField
          label="Search users"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          inputProps={{ 'data-testid': 'user-search-input' }}
        />
        <FormControl sx={{ minWidth: 180 }}>
          <InputLabel id="user-status-filter-label">Status</InputLabel>
          <Select
            labelId="user-status-filter-label"
            label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            inputProps={{ 'data-testid': 'user-status-filter' }}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="Invited">Invited</MenuItem>
            <MenuItem value="Suspended">Suspended</MenuItem>
          </Select>
        </FormControl>
        <Button variant="contained" startIcon={<AddIcon />} data-testid="add-user-button">
          Add User
        </Button>
      </Stack>
      <TableContainer component={Paper}>
        <Table aria-label="Users table" data-testid="users-table">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredUsers.map((user) => (
              <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                <TableCell>{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.status}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Button component={RouterLink} to={`/automation-playground/users/${user.id}`} size="small">
                      Detail
                    </Button>
                    <IconButton aria-label={`Edit user ${user.name}`} data-testid={`edit-user-${user.id}`} size="small">
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton aria-label={`Delete user ${user.name}`} data-testid={`delete-user-${user.id}`} size="small">
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                    {/* This intentionally ambiguous button is used to test low-confidence selector detection. */}
                    <IconButton size="small">
                      <MoreVertIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export function AutomationUserDetailPage() {
  const { id } = useParams();
  const user = users.find((item) => item.id === id) ?? users[0];

  return (
    <Card data-testid="user-detail-card">
      <CardContent>
        <Stack spacing={1.5}>
          <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="user-detail-heading">
            {user.name}
          </Typography>
          <Typography data-testid="user-detail-email">Email: {user.email}</Typography>
          <Typography data-testid="user-detail-status">Status: {user.status}</Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" data-testid="edit-user-button">
              Edit User
            </Button>
            <Button component={RouterLink} to="/automation-playground/users" variant="outlined" data-testid="back-to-users-link">
              Back to Users
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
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
    <Card>
      <CardContent>
        <Stack component="form" onSubmit={submitForm} spacing={2} sx={{ maxWidth: 640 }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Forms
          </Typography>
          <TextField
            label="Project Name"
            value={projectName}
            onChange={(event) => setProjectName(event.target.value)}
            inputProps={{ 'data-testid': 'project-name-input' }}
          />
          <TextField label="Description" multiline minRows={3} inputProps={{ 'data-testid': 'description-textarea' }} />
          <FormControl>
            <InputLabel id="priority-label">Priority</InputLabel>
            <Select labelId="priority-label" label="Priority" defaultValue="Medium" inputProps={{ 'data-testid': 'priority-select' }}>
              <MenuItem value="High">High</MenuItem>
              <MenuItem value="Medium">Medium</MenuItem>
              <MenuItem value="Low">Low</MenuItem>
            </Select>
          </FormControl>
          <FormControl>
            <FormLabel id="test-type-label">Test Type</FormLabel>
            <RadioGroup row aria-labelledby="test-type-label" name="test-type" defaultValue="Smoke" data-testid="test-type-radio-group">
              <FormControlLabel value="Smoke" control={<Radio />} label="Smoke" />
              <FormControlLabel value="Regression" control={<Radio />} label="Regression" />
              <FormControlLabel value="E2E" control={<Radio />} label="E2E" />
            </RadioGroup>
          </FormControl>
          <FormControlLabel
            control={<Checkbox inputProps={{ 'data-testid': 'enable-notifications-checkbox' }} />}
            label="Enable notifications"
          />
          <Button type="submit" variant="contained" data-testid="submit-form-button">
            Submit
          </Button>
          <Box data-testid="form-message" aria-live="polite">
            {message && <Alert severity={isError ? 'error' : 'success'}>{message}</Alert>}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function AutomationTablePage() {
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="table-heading">
        Testcase CSV and Generation Table
      </Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Button variant="contained" startIcon={<UploadFileIcon />} data-testid="csv-import-button">
          Import Testcase CSV
        </Button>
        <Button variant="outlined" data-testid="column-mapping-button">
          Open Column Mapping
        </Button>
        <Button variant="outlined" data-testid="ai-generation-bundle-button">
          Build AI Generation Bundle
        </Button>
        <Button variant="outlined" data-testid="local-playwright-draft-button">
          Generate Local Playwright Draft
        </Button>
        <Button variant="outlined" data-testid="automated-test-generation-button">
          Generate Automated Tests
        </Button>
      </Stack>
      <TableContainer component={Paper}>
        <Table aria-label="Imported testcase table" data-testid="testcase-table">
          <TableHead>
            <TableRow>
              <TableCell>Test Case ID</TableCell>
              <TableCell>Feature</TableCell>
              <TableCell>Scenario</TableCell>
              <TableCell>Mapped Selector</TableCell>
              <TableCell>Review</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {[
              ['LOGIN-001', 'Login', 'Valid credentials', 'login-button', 'Ready'],
              ['USERS-002', 'Users', 'Search Alice', 'user-search-input', 'Ready'],
              ['ICON-004', 'Icon Buttons', 'Ambiguous icon click', 'unknown icon-only button', 'Needs review'],
            ].map((row) => (
              <TableRow key={row[0]} data-testid={`testcase-row-${row[0].toLowerCase()}`}>
                {row.map((cell) => (
                  <TableCell key={cell}>{cell}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export function AutomationModalPage() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const sendInvitation = () => {
    if (!email.trim()) {
      setIsError(true);
      setMessage('Email is required');
      return;
    }
    setIsError(false);
    setMessage('Invitation sent successfully');
    setOpen(false);
  };

  return (
    <Box sx={{ display: 'grid', gap: 2, justifyItems: 'start' }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }}>
        Modal
      </Typography>
      <Button variant="contained" onClick={() => setOpen(true)} data-testid="open-invitation-modal-button">
        Open Invitation Modal
      </Button>
      <Box data-testid="invitation-message" aria-live="polite">
        {message && <Alert severity={isError ? 'error' : 'success'}>{message}</Alert>}
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="invite-user-dialog-title" data-testid="invite-user-dialog">
        <DialogTitle id="invite-user-dialog-title">
          Invite User
          <IconButton aria-label="Close invitation modal" onClick={() => setOpen(false)} data-testid="close-invitation-modal-button" sx={{ position: 'absolute', right: 8, top: 8 }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2, minWidth: 360 }}>
          <TextField label="Email" value={email} onChange={(event) => setEmail(event.target.value)} inputProps={{ 'data-testid': 'invitation-email-input' }} />
          <FormControl>
            <InputLabel id="invitation-role-label">Role</InputLabel>
            <Select labelId="invitation-role-label" label="Role" defaultValue="Viewer" inputProps={{ 'data-testid': 'invitation-role-select' }}>
              <MenuItem value="Viewer">Viewer</MenuItem>
              <MenuItem value="Editor">Editor</MenuItem>
              <MenuItem value="Admin">Admin</MenuItem>
            </Select>
          </FormControl>
          {isError && <FormHelperText error data-testid="invitation-validation">Email is required</FormHelperText>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} data-testid="cancel-invitation-button">
            Cancel
          </Button>
          <Button variant="contained" onClick={sendInvitation} data-testid="send-invitation-button">
            Send Invitation
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export function AutomationIconButtonsPage() {
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }}>
        Icon Buttons
      </Typography>
      <TableContainer component={Paper}>
        <Table aria-label="Icon button selector confidence examples" data-testid="icon-buttons-table">
          <TableHead>
            <TableRow>
              <TableCell>Confidence</TableCell>
              <TableCell>Example</TableCell>
              <TableCell>Button</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>Good</TableCell>
              <TableCell>Uses data-testid</TableCell>
              <TableCell>
                <IconButton aria-label="Save favorite report" data-testid="good-icon-data-testid">
                  <StarIcon />
                </IconButton>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Good</TableCell>
              <TableCell>Uses aria-label</TableCell>
              <TableCell>
                <IconButton aria-label="Refresh report">
                  <RefreshIcon />
                </IconButton>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Medium</TableCell>
              <TableCell>Uses title only</TableCell>
              <TableCell>
                <IconButton title="More information">
                  <InfoIcon />
                </IconButton>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Bad</TableCell>
              <TableCell>No text, aria-label, or data-testid</TableCell>
              <TableCell>
                <IconButton>
                  <MoreVertIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      <Button variant="outlined">Duplicate Action</Button>
      <Button variant="outlined">Duplicate Action</Button>
    </Box>
  );
}

export function AutomationSettingsPage() {
  const [message, setMessage] = useState('');

  return (
    <Card>
      <CardContent>
        <Stack spacing={2} sx={{ maxWidth: 560 }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Settings
          </Typography>
          <FormControlLabel
            control={<Switch defaultChecked inputProps={{ 'data-testid': 'auto-save-switch' }} />}
            label="Enable auto save"
          />
          <FormControlLabel
            control={<Switch inputProps={{ 'data-testid': 'selector-review-switch' }} />}
            label="Require selector review"
          />
          <FormControlLabel
            control={<Switch defaultChecked inputProps={{ 'data-testid': 'draft-generation-switch' }} />}
            label="Enable local draft generation"
          />
          <Stack direction="row" spacing={1}>
            <Button variant="contained" startIcon={<SaveIcon />} onClick={() => setMessage('Settings saved successfully')} data-testid="save-settings-button">
              Save Settings
            </Button>
            <Button variant="outlined" startIcon={<SettingsIcon />} onClick={() => setMessage('Settings reset successfully')} data-testid="reset-settings-button">
              Reset
            </Button>
          </Stack>
          <Box data-testid="settings-message" aria-live="polite">
            {message && <Alert severity="success">{message}</Alert>}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
