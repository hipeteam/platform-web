import { FormEvent, useState } from 'react';
import { Link as RouterLink, Navigate, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  Link,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { AutomationPlaygroundProvider, appPrefix, demoAccounts, slug, usePlayground } from '../features/automation-playground/playground-context';
import type { DemoAccount, PlaygroundUser } from '../features/automation-playground/playground-context';
import { PlaygroundPageCard } from '../features/automation-playground/playground-page-card';
import {
  Add as AddIcon,
  ArrowBack as ArrowBackIcon,
  CheckCircleOutline as ApproveIcon,
  DeleteOutline as DeleteIcon,
  EditOutlined as EditIcon,
  MoreVert as MoreVertIcon,
  PersonOutline as PersonIcon,
  Publish as PublishIcon,
  StopCircleOutlined as StopIcon,
  UploadFile as UploadFileIcon,
} from '@mui/icons-material';

const appSidebarGroups = [
  {
    label: 'Dashboard',
    items: [
      ['Dashboard', `${appPrefix}/dashboard`, 'dashboard-link'],
    ],
  },
  {
    label: 'System',
    items: [
      ['Users', `${appPrefix}/system/users`, 'users-link'],
      ['Settings', `${appPrefix}/system/settings`, 'system-settings-link'],
    ],
  },
  {
    label: 'Organization',
    items: [
      ['Organizations', `${appPrefix}/organizations`, 'organizations-link'],
      ['Organization Users', `${appPrefix}/organizations/org-001/users`, 'organization-users-link'],
      ['Organization Projects', `${appPrefix}/organizations/org-001/projects`, 'organization-projects-link'],
      ['Organization Files', `${appPrefix}/organizations/org-001/files`, 'organization-files-link'],
    ],
  },
  {
    label: 'Projects',
    items: [
      ['Projects', `${appPrefix}/projects`, 'projects-link'],
      ['New Project', `${appPrefix}/projects/new`, 'new-project-link'],
      ['Project Members', `${appPrefix}/projects/prj-001/members`, 'project-members-link'],
      ['Project Approvals', `${appPrefix}/projects/prj-001/approvals`, 'project-approvals-link'],
    ],
  },
  {
    label: 'Operations',
    items: [
      ['Approvals', `${appPrefix}/approvals`, 'approvals-link'],
      ['Files', `${appPrefix}/files`, 'files-link'],
      ['Audit Logs', `${appPrefix}/audit-logs`, 'nav-audit-logs-link'],
      ['Reports', `${appPrefix}/reports`, 'reports-link'],
    ],
  },
] as const;

export function AutomationPlaygroundLayout() {
  return (
    <AutomationPlaygroundProvider>
      <Outlet />
    </AutomationPlaygroundProvider>
  );
}

export function AutomationPlaygroundIndex() {
  const { isAuthenticated } = usePlayground();
  return <Navigate to={isAuthenticated ? '/app/dashboard' : '/login'} replace />;
}


export function AutomationAppShell() {
  const { currentUser, logout, canAccessPath } = usePlayground();
  const navigate = useNavigate();
  const location = useLocation();
  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  
  const pathSegments = location.pathname
    .replace(appPrefix, '')
    .split('/')
    .filter(Boolean);
  
  return (
    <Box data-testid="app-shell" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '280px 1fr' }, minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box data-testid="qa-lab-app-shell" sx={{ display: 'contents' }}>
        <Box data-testid="app-sidebar" component="aside" sx={{ borderRight: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', p: 2.5, overflowY: 'auto' }}>
          <Box data-testid="qa-lab-sidebar" sx={{ display: 'contents' }}>
            <Typography variant="h6" sx={{ fontWeight: 900, mb: 0.5 }}>QA Lab</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Role-based demo workflows
            </Typography>
            <Stack spacing={2.25}>
              {appSidebarGroups.map((group) => {
                const visibleItems = group.items.filter(([, path]) => canAccessPath(path));
                if (visibleItems.length === 0) return null;
                return (
                  <Box key={group.label}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 800, mb: 0.75, textTransform: 'uppercase' }}>
                      {group.label}
                    </Typography>
                    <Stack spacing={0.75}>
                      {visibleItems.map(([label, path, testId]) => (
                        <Button
                          key={path}
                          component={RouterLink}
                          to={path}
                          variant={location.pathname.startsWith(path) ? 'contained' : 'text'}
                          size="small"
                          sx={{ justifyContent: 'flex-start' }}
                          data-testid={testId}
                        >
                          {label}
                        </Button>
                      ))}
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        </Box>
        <Box sx={{ minWidth: 0, overflow: 'auto' }}>
          <Paper data-testid="app-header" component="header" elevation={0} sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider', borderRadius: 0 }}>
            <Box data-testid="qa-lab-header" sx={{ display: 'contents' }}>
              <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" alignItems={{ lg: 'flex-start' }} spacing={2}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 900 }}>QA Lab</Typography>
                  <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                    Production-like QA demo app for Sheet2Playwright scans, role-based flows, Playwright drafts, and local reports.
                  </Typography>
                  <Breadcrumbs aria-label="breadcrumb" data-testid="app-breadcrumbs" sx={{ mt: 1.5 }}>
                    <Box data-testid="qa-lab-breadcrumbs" sx={{ display: 'contents' }}>
                      <Link color="inherit" component={RouterLink} to="/app/dashboard">
                        Dashboard
                      </Link>
                      {pathSegments.map((segment, index) => (
                        <Typography key={`${segment}-${index}`} color="text.primary">
                          {segment.replace(/-/g, ' ')}
                        </Typography>
                      ))}
                    </Box>
                  </Breadcrumbs>
                </Box>
                {currentUser && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <Chip icon={<PersonIcon />} label={currentUser.email} data-testid="app-current-user" />
                    <Box data-testid="qa-lab-current-user" sx={{ display: 'contents' }} />
                    <Chip label={currentUser.role} color="primary" variant="outlined" data-testid="app-current-role" />
                    <Box data-testid="qa-lab-current-role" sx={{ display: 'contents' }} />
                    <Button onClick={handleLogout} variant="outlined" color="secondary" data-testid="app-logout-button">
                      Logout
                    </Button>
                    <Box data-testid="qa-lab-logout-button" sx={{ display: 'contents' }} />
                  </Box>
                )}
              </Stack>
            </Box>
          </Paper>
          <Box component="main" data-testid="app-content" sx={{ p: 3 }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export function AutomationBusinessRoute() {
  const { isAuthenticated, canAccessPath } = usePlayground();
  const location = useLocation();
  
  if (!isAuthenticated) {
    if (location.pathname === appPrefix) {
      return <Navigate to="/login" replace />;
    }
    const returnUrl = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />;
  }

  if (location.pathname === appPrefix) {
    return <Navigate to={`${appPrefix}/dashboard`} replace />;
  }
  
  if (!canAccessPath(location.pathname)) {
    return <AutomationAccessDeniedPage />;
  }
  
  return <AutomationAppShell />;
}


export function AutomationLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, login } = usePlayground();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={`${appPrefix}/dashboard`} replace />;
  }

  const handleLogin = () => {
    if (login(email, password, remember)) {
      setError('');
      navigate(searchParams.get('returnUrl') || `${appPrefix}/dashboard`, { replace: true });
    } else {
      setError('Invalid email or password');
    }
  };

  const fillDemoAccount = (account: DemoAccount) => {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  return (
    <Box sx={{ minHeight: 'calc(100vh - 48px)', display: 'grid', placeItems: 'center', px: 2 }}>
      <Stack spacing={3} sx={{ width: '100%', maxWidth: 460 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 900 }} data-testid="login-page-heading">
            Sign in
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Production-like QA demo app for Sheet2Playwright scans, role-based flows, Playwright drafts, and local reports.
          </Typography>
        </Box>
        <Paper component="form" onSubmit={(e) => { e.preventDefault(); handleLogin(); }} elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider' }} data-testid="login-page">
          <Stack spacing={2}>
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} inputProps={{ 'data-testid': 'login-email-input' }} autoComplete="email" />
            <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} inputProps={{ 'data-testid': 'login-password-input' }} autoComplete="current-password" />
            <FormControlLabel control={<Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)} data-testid="remember-me-checkbox" />} label="Remember me" />
            <Button type="submit" variant="contained" size="large" data-testid="login-button">
              Login
            </Button>
            <Box data-testid="login-error" aria-live="polite">
              {error && <Alert severity="error">{error}</Alert>}
            </Box>
          </Stack>
        </Paper>
        <Stack spacing={1}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Demo role quick-fill</Typography>
          <Grid container spacing={1}>
            {demoAccounts.map((account) => (
              <Grid item xs={12} sm={6} key={account.email}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => fillDemoAccount(account)}
                  data-testid={`login-as-${account.role.replace('_', '-')}-button`}
                >
                  {account.role.replace('_', ' ')}
                </Button>
              </Grid>
            ))}
          </Grid>
        </Stack>
      </Stack>
    </Box>
  );
}

export function AutomationAccessDeniedPage() {
  const { role } = usePlayground();
  return (
    <PlaygroundPageCard title="Access Denied" testId="access-denied-page">
      <Alert severity="warning">Your demo role cannot open this protected business page.</Alert>
      <Typography data-testid="access-denied-role">Role: {role ?? 'anonymous'}</Typography>
      <Button component={RouterLink} to={`${appPrefix}/dashboard`} variant="contained" data-testid="back-to-dashboard-button">
        Back to Dashboard
      </Button>
    </PlaygroundPageCard>
  );
}

export function AutomationDashboardPage() {
  const { users, projects, approvals, files, canAccessPath } = usePlayground();
  const metrics = [
    ['Total Users', users.length, 'dashboard-total-users'],
    ['Pending Approvals', approvals.filter((item) => item.status === 'Pending').length, 'dashboard-pending-approvals'],
    ['Active Projects', projects.filter((item) => item.status === 'Active').length, 'dashboard-active-projects'],
    ['Published Files', files.filter((item) => item.status === 'Published').length, 'dashboard-published-files'],
  ];
  const links = [
    ['Organizations', `${appPrefix}/organizations`],
    ['Projects', `${appPrefix}/projects`],
    ['Approvals', `${appPrefix}/approvals`],
    ['Files', `${appPrefix}/files`],
    ['Audit Logs', `${appPrefix}/audit-logs`],
    ['Reports', `${appPrefix}/reports`],
    ['System Settings', `${appPrefix}/system/settings`],
  ];
  const visibleLinks = links.filter(([, path]) => canAccessPath(path));
  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="dashboard-heading">
        QA Lab Dashboard
      </Typography>
      <Grid container spacing={2}>
        {metrics.map(([label, value, testId]) => (
          <Grid item xs={12} md={3} key={label}>
            <Paper sx={{ p: 2 }} data-testid={String(testId)}>
              <Typography color="text.secondary">{label}</Typography>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                {value}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={2}>
        {visibleLinks.map(([label, path]) => (
          <Grid item xs={12} sm={6} md={4} key={label}>
            <Paper sx={{ p: 2, height: '100%' }}>
              <Stack spacing={1} alignItems="flex-start">
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{label}</Typography>
                <Button component={RouterLink} to={path} variant="outlined" data-testid={`dashboard-${slug(label)}-link`}>
                  Open
                </Button>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

export function AutomationUsersPage() {
  const { users } = usePlayground();
  const [search, setSearch] = useState('');
  const filteredUsers = users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="users-heading">
          Users
        </Typography>
        <Button component={RouterLink} to="/app/system/users/new" variant="contained" startIcon={<AddIcon />} data-testid="users-add-button">
          Add User
        </Button>
      </Stack>
      <TextField label="Search users" value={search} onChange={(event) => setSearch(event.target.value)} inputProps={{ 'data-testid': 'users-search-input' }} sx={{ maxWidth: 360 }} />
      <UsersTable users={filteredUsers} />
    </Box>
  );
}

function UsersTable({ users }: { users: PlaygroundUser[] }) {
  return (
    <TableContainer component={Paper}>
      <Table aria-label="Users table" data-testid="users-table">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell><TableCell>Email</TableCell><TableCell>Status</TableCell><TableCell>Role</TableCell><TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
              <TableCell>{user.name}</TableCell><TableCell>{user.email}</TableCell><TableCell>{user.status}</TableCell><TableCell>{user.role}</TableCell>
              <TableCell>
                <Stack direction="row" spacing={1}>
                  <Button component={RouterLink} to={`/app/system/users/${user.id}`} size="small" data-testid={`user-detail-link-${user.id}`}>
                    Detail
                  </Button>
                  <IconButton aria-label={`Edit user ${user.name}`} data-testid={`edit-user-${user.id}`} size="small"><EditIcon fontSize="small" /></IconButton>
                  <IconButton aria-label={`Delete user ${user.name}`} data-testid={`delete-user-${user.id}`} size="small"><DeleteIcon fontSize="small" /></IconButton>
                  {/* This intentionally ambiguous element is used to test low-confidence selector detection. */}
                  <Button size="small">Review</Button>
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function AutomationUserDetailPage() {
  const { id } = useParams();
  const { users } = usePlayground();
  const user = users.find((item) => item.id === id) ?? users[0];
  return (
    <PlaygroundPageCard title={user.name} testId="user-detail-card">
      <Typography data-testid="user-detail-email">Email: {user.email}</Typography>
      <Typography data-testid="user-detail-status">Status: {user.status}</Typography>
      <Typography data-testid="user-detail-role">Role: {user.role}</Typography>
      <Button component={RouterLink} to="/app/system/users" startIcon={<ArrowBackIcon />} variant="outlined" data-testid="back-to-users-link">
        Back to Users
      </Button>
    </PlaygroundPageCard>
  );
}

export function AutomationUserNewPage() {
  return (
    <PlaygroundPageCard title="Invite User" testId="invite-user-page">
      <TextField label="Email" defaultValue="new.user@example.com" inputProps={{ 'data-testid': 'invite-page-email-input' }} />
      <FormControl>
        <InputLabel id="invite-page-role-label">Role</InputLabel>
        <Select labelId="invite-page-role-label" label="Role" defaultValue="Viewer" inputProps={{ 'data-testid': 'invite-page-role-select' }}>
          <MenuItem value="Viewer">Viewer</MenuItem><MenuItem value="Reviewer">Reviewer</MenuItem><MenuItem value="Admin">Admin</MenuItem>
        </Select>
      </FormControl>
      <Alert severity="info">Project invitations are tested from the project members page.</Alert>
    </PlaygroundPageCard>
  );
}

export {
  AutomationOrganizationDetailPage,
  AutomationOrganizationNewPage,
  AutomationOrganizationsPage,
  AutomationProjectDetailPage,
  AutomationProjectMembersPage,
  AutomationProjectNewPage,
  AutomationProjectsPage,
} from '../features/automation-playground/playground-project-pages';
export function AutomationApprovalsPage() {
  const { approvals, projectName } = usePlayground();
  const [status, setStatus] = useState('All');
  const filtered = status === 'All' ? approvals : approvals.filter((approval) => approval.status === status);
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="approvals-heading">Approvals</Typography>
        <FormControl sx={{ minWidth: 180 }}>
          <InputLabel id="approval-status-filter-label">Status</InputLabel>
          <Select labelId="approval-status-filter-label" label="Status" value={status} onChange={(event) => setStatus(event.target.value)} inputProps={{ 'data-testid': 'approval-status-filter' }}>
            <MenuItem value="All">All</MenuItem><MenuItem value="Pending">Pending</MenuItem><MenuItem value="Approved">Approved</MenuItem><MenuItem value="Rejected">Rejected</MenuItem>
          </Select>
        </FormControl>
      </Stack>
      <TableContainer component={Paper}>
        <Table aria-label="Approvals table" data-testid="approvals-table">
          <TableHead><TableRow><TableCell>Request</TableCell><TableCell>Project</TableCell><TableCell>Status</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {filtered.map((approval) => (
              <TableRow key={approval.id} data-testid={`approval-row-${approval.id}`}>
                <TableCell>{approval.title}</TableCell><TableCell>{projectName(approval.projectId)}</TableCell><TableCell>{approval.status}</TableCell>
                <TableCell><Button component={RouterLink} to={`/app/approvals/${approval.id}`} data-testid={`approval-detail-link-${approval.id}`}>Review</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export function AutomationApprovalDetailPage() {
  const { approvalId } = useParams();
  const { approvals, approveRequest, rejectRequest, canReview } = usePlayground();
  const approval = approvals.find((item) => item.id === approvalId) ?? approvals[0];
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <PlaygroundPageCard title={approval.title} testId="approval-detail-card">
      <Typography data-testid="approval-status">Status: {approval.status}</Typography>
      {canReview && (
        <Stack direction="row" spacing={1}>
          <Button variant="contained" startIcon={<ApproveIcon />} onClick={() => setOpen(true)} data-testid="approve-request-button">Approve</Button>
          <Button variant="outlined" color="error" onClick={() => rejectRequest(approval.id)} data-testid="reject-request-button">Reject</Button>
        </Stack>
      )}
      <Box data-testid="approval-success-message" aria-live="polite">{message && <Alert severity="success">{message}</Alert>}</Box>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="approval-confirm-title">
        <DialogTitle id="approval-confirm-title">Confirm Approve</DialogTitle>
        <DialogContent><Typography>Approve this request for the demo workflow?</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => { approveRequest(approval.id); setMessage('Approval approved successfully'); setOpen(false); }} data-testid="confirm-approve-button">Confirm Approve</Button>
        </DialogActions>
      </Dialog>
    </PlaygroundPageCard>
  );
}

export function AutomationFilesPage() {
  const { files, publishFile, stopFile, projectName, canWrite } = usePlayground();
  const hasRegressionPlan = files.some((file) => file.name === 'regression-plan.pdf');
  const primaryActionFileId = hasRegressionPlan ? 'file-regression-plan-pdf' : 'file-001';
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="files-heading">Files</Typography>
        {canWrite && <Button component={RouterLink} to={`${appPrefix}/files/upload`} variant="contained" startIcon={<UploadFileIcon />} data-testid="upload-file-button">Upload File</Button>}
      </Stack>
      <TableContainer component={Paper}>
        <Table aria-label="Files table" data-testid="files-table">
          <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Project</TableCell><TableCell>Status</TableCell><TableCell>Owner</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {files.map((file) => (
              <TableRow key={file.id} data-testid={`file-row-${file.id}`}>
                <TableCell>{file.name}</TableCell><TableCell>{projectName(file.projectId)}</TableCell><TableCell data-testid={`file-status-${file.id}`}>{file.status}</TableCell><TableCell>{file.owner}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    {canWrite && <Button startIcon={<PublishIcon />} onClick={() => publishFile(file.id)} data-testid={file.id === primaryActionFileId ? 'publish-file-button' : `file-publish-button-${file.id}`}>Publish</Button>}
                    {canWrite && <Button startIcon={<StopIcon />} color="error" onClick={() => stopFile(file.id)} data-testid={file.id === primaryActionFileId ? 'emergency-stop-file-button' : `file-emergency-stop-button-${file.id}`}>Emergency Stop</Button>}
                    {/* This intentionally ambiguous element is used to test low-confidence selector detection. */}
                    <IconButton><MoreVertIcon /></IconButton>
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

export function AutomationFileUploadPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { projects, uploadFile } = usePlayground();
  const [fileName, setFileName] = useState('');
  const [projectId, setProjectId] = useState(searchParams.get('projectId') || projects[0]?.id || '');
  const [success, setSuccess] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fileName.trim()) return;
    uploadFile(fileName.trim(), projectId);
    setSuccess('File uploaded successfully');
    setTimeout(() => navigate('/app/files'), 50);
  };
  return (
    <PlaygroundPageCard title="Upload File" testId="file-upload-page">
      <Stack component="form" spacing={2} onSubmit={submit} sx={{ maxWidth: 520 }}>
        <TextField label="File Name" value={fileName} onChange={(event) => setFileName(event.target.value)} inputProps={{ 'data-testid': 'file-name-input' }} />
        <FormControl>
          <InputLabel id="file-project-label">Project</InputLabel>
          <Select labelId="file-project-label" label="Project" value={projectId} onChange={(event) => setProjectId(event.target.value)} inputProps={{ 'data-testid': 'file-project-select' }}>
            {projects.map((project) => <MenuItem key={project.id} value={project.id}>{project.name}</MenuItem>)}
          </Select>
        </FormControl>
        <Button type="submit" variant="contained" startIcon={<UploadFileIcon />} data-testid="confirm-upload-file-button">Upload</Button>
        <Box data-testid="file-upload-success-toast" aria-live="polite">{success && <Alert severity="success">{success}</Alert>}</Box>
      </Stack>
    </PlaygroundPageCard>
  );
}

export {
  AutomationAuditLogsPage,
  AutomationFormsPage,
  AutomationHelpPage,
  AutomationIconButtonsPage,
  AutomationModalPage,
  AutomationNotificationsPage,
  AutomationPublicFilesPage,
  AutomationReportsPage,
  AutomationSettingsPage,
  AutomationSystemPage,
  AutomationTestReportGuidePage,
} from '../features/automation-playground/playground-support-pages';