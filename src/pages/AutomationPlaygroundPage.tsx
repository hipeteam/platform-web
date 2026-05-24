import { FormEvent, ReactNode, createContext, useContext, useMemo, useState } from 'react';
import { Link as RouterLink, Navigate, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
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
  ArrowBack as ArrowBackIcon,
  CheckCircleOutline as ApproveIcon,
  Close as CloseIcon,
  DeleteOutline as DeleteIcon,
  EditOutlined as EditIcon,
  InfoOutlined as InfoIcon,
  MoreVert as MoreVertIcon,
  PersonOutline as PersonIcon,
  Publish as PublishIcon,
  Refresh as RefreshIcon,
  SaveOutlined as SaveIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
  StopCircleOutlined as StopIcon,
  UploadFile as UploadFileIcon,
  StarBorder as StarIcon,
} from '@mui/icons-material';

type UserStatus = 'Active' | 'Invited' | 'Suspended';
type PlaygroundUser = { id: string; name: string; email: string; status: UserStatus; role: string };
type Organization = { id: string; name: string; plan: string; owner: string };
type Project = { id: string; name: string; organizationId: string; ownerId: string; status: string };
type ProjectMember = { id: string; projectId: string; email: string; role: string; status: string };
type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';
type Approval = { id: string; title: string; projectId: string; requester: string; status: ApprovalStatus };
type DemoFileStatus = 'Draft' | 'Published' | 'Stopped';
type DemoFile = { id: string; name: string; projectId: string; status: DemoFileStatus; owner: string };
type AuditLog = { id: string; time: string; action: string; target: string };
type DemoRole = 'system_admin' | 'org_admin' | 'reviewer' | 'viewer';
type DemoAccount = { email: string; password: string; name: string; role: DemoRole; organizationId?: string };

const adminEmail = 'admin@example.com';
const adminPassword = 'Password123';
const authStorageKey = 'qaLab.demoAuth';
const legacyAuthStorageKey = 'automationPlayground.demoAuth';
const appPrefix = '/app';

const demoAccounts: DemoAccount[] = [
  { email: adminEmail, password: adminPassword, name: 'Alice Tanaka', role: 'system_admin' },
  { email: 'org.admin@example.com', password: adminPassword, name: 'Olivia Org Admin', role: 'org_admin', organizationId: 'org-001' },
  { email: 'reviewer@example.com', password: adminPassword, name: 'Rina Reviewer', role: 'reviewer', organizationId: 'org-001' },
  { email: 'viewer@example.com', password: adminPassword, name: 'Victor Viewer', role: 'viewer', organizationId: 'org-001' },
];

const seedUsers: PlaygroundUser[] = [
  { id: 'u001', name: 'Alice Tanaka', email: adminEmail, status: 'Active', role: 'system_admin' },
  { id: 'u002', name: 'Olivia Org Admin', email: 'org.admin@example.com', status: 'Active', role: 'org_admin' },
  { id: 'u003', name: 'Rina Reviewer', email: 'reviewer@example.com', status: 'Active', role: 'reviewer' },
  { id: 'u004', name: 'Victor Viewer', email: 'viewer@example.com', status: 'Active', role: 'viewer' },
  { id: 'u005', name: 'Bob Sato', email: 'bob@example.com', status: 'Invited', role: 'Editor' },
];

const seedOrganizations: Organization[] = [
  { id: 'org-001', name: 'SPlus QA Lab', plan: 'Enterprise', owner: 'Alice Tanaka' },
  { id: 'org-002', name: 'Couix Demo Org', plan: 'Team', owner: 'Bob Sato' },
];

const seedProjects: Project[] = [
  { id: 'prj-001', name: 'Playwright Migration', organizationId: 'org-001', ownerId: 'u001', status: 'Active' },
  { id: 'prj-002', name: 'Selector Mapping Pilot', organizationId: 'org-002', ownerId: 'u002', status: 'Planning' },
];

const seedMembers: ProjectMember[] = [
  { id: 'mem-001', projectId: 'prj-001', email: adminEmail, role: 'Owner', status: 'Active' },
  { id: 'mem-002', projectId: 'prj-002', email: 'bob@example.com', role: 'Editor', status: 'Active' },
];

const seedApprovals: Approval[] = [
  { id: 'apv-001', title: 'Request access to QA Dashboard', projectId: 'prj-001', requester: 'Alice Tanaka', status: 'Pending' },
  { id: 'apv-002', title: 'Publish file "release-note.pdf"', projectId: 'prj-002', requester: 'Bob Sato', status: 'Pending' },
];

const seedFiles: DemoFile[] = [
  { id: 'file-001', name: 'release-note.pdf', projectId: 'prj-001', status: 'Draft', owner: 'Alice Tanaka' },
  { id: 'file-002', name: 'public-guide.pdf', projectId: 'prj-002', status: 'Published', owner: 'Bob Sato' },
];

const seedAuditLogs: AuditLog[] = [
  { id: 'log-001', time: '2026-05-01 09:00', action: 'User invited', target: 'bob@example.com' },
  { id: 'log-002', time: '2026-05-02 10:30', action: 'Project created', target: 'Playwright Migration' },
  { id: 'log-003', time: '2026-05-03 14:15', action: 'File published', target: 'public-guide.pdf' },
];

type PlaygroundState = {
  isAuthenticated: boolean;
  currentUser: DemoAccount | null;
  role: DemoRole | null;
  users: PlaygroundUser[];
  organizations: Organization[];
  projects: Project[];
  members: ProjectMember[];
  approvals: Approval[];
  files: DemoFile[];
  auditLogs: AuditLog[];
  addOrganization: (name: string, plan: string) => Organization;
  addProject: (name: string, organizationId: string, ownerId: string) => Project;
  inviteMember: (projectId: string, email: string, role: string) => void;
  submitApproval: (projectId: string, title: string) => Approval;
  approveRequest: (approvalId: string) => void;
  rejectRequest: (approvalId: string) => void;
  uploadFile: (name: string, projectId: string) => DemoFile;
  publishFile: (fileId: string) => void;
  stopFile: (fileId: string) => void;
  orgName: (id: string) => string;
  projectName: (id: string) => string;
  userName: (id: string) => string;
  login: (email: string, password: string, remember: boolean) => boolean;
  logout: () => void;
  canAccessPath: (path: string) => boolean;
  canWrite: boolean;
  canReview: boolean;
};

const PlaygroundContext = createContext<PlaygroundState | null>(null);

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item';
}

function findStoredAccount() {
  if (typeof window === 'undefined') return null;
  const stored = window.sessionStorage.getItem(authStorageKey) || window.localStorage.getItem(authStorageKey) || window.sessionStorage.getItem(legacyAuthStorageKey) || window.localStorage.getItem(legacyAuthStorageKey);
  if (!stored) return null;
  if (stored === 'true') return demoAccounts[0];
  return demoAccounts.find((account) => account.email === stored) ?? null;
}

function canAccessBusinessPath(role: DemoRole | null, path: string) {
  if (!role) return false;
  if (role === 'system_admin') return true;

  const relativePath = path.replace(appPrefix, '').replace(/^\/+/, '') || 'dashboard';
  const section = relativePath.split('/')[0];
  if (relativePath.startsWith('system')) return false;
  if (relativePath === 'projects/new' || relativePath.includes('/members') || relativePath === 'files/upload') {
    return role === 'org_admin';
  }
  if (role === 'org_admin') {
    return ['dashboard', 'organizations', 'projects', 'approvals', 'files', 'audit-logs', 'reports'].includes(section);
  }
  if (role === 'reviewer') {
    return ['dashboard', 'approvals', 'files', 'audit-logs', 'reports'].includes(section);
  }
  return ['dashboard', 'files', 'audit-logs', 'reports'].includes(section);
}

function usePlayground() {
  const state = useContext(PlaygroundContext);
  if (!state) throw new Error('QA Lab state is missing');
  return state;
}

function AutomationPlaygroundProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<DemoAccount | null>(() => findStoredAccount());
  const [users, setUsers] = useState(seedUsers);
  const [organizations, setOrganizations] = useState(seedOrganizations);
  const [projects, setProjects] = useState(seedProjects);
  const [members, setMembers] = useState(seedMembers);
  const [approvals, setApprovals] = useState(seedApprovals);
  const [files, setFiles] = useState(seedFiles);
  const [auditLogs, setAuditLogs] = useState(seedAuditLogs);
  const isAuthenticated = Boolean(currentUser);
  const role = currentUser?.role ?? null;
  const canWrite = role === 'system_admin' || role === 'org_admin';
  const canReview = role === 'system_admin' || role === 'org_admin' || role === 'reviewer';

  const addAudit = (action: string, target: string) => {
    setAuditLogs((current) => [
      ...current,
      { id: `log-${current.length + 1}`, time: `2026-05-23 12:${String(current.length + 10).padStart(2, '0')}`, action, target },
    ]);
  };

  const value = useMemo<PlaygroundState>(() => ({
    isAuthenticated,
    currentUser,
    role,
    users,
    organizations,
    projects,
    members,
    approvals,
    files,
    auditLogs,
    addOrganization: (name, plan) => {
      const organization = { id: `org-${slug(name)}`, name, plan, owner: 'Alice Tanaka' };
      setOrganizations((current) => [...current.filter((item) => item.id !== organization.id), organization]);
      addAudit('Organization created', name);
      return organization;
    },
    addProject: (name, organizationId, ownerId) => {
      const project = { id: `prj-${slug(name)}`, name, organizationId, ownerId, status: 'Active' };
      setProjects((current) => [...current.filter((item) => item.id !== project.id), project]);
      addAudit('Project created', name);
      return project;
    },
    inviteMember: (projectId, email, role) => {
      setMembers((current) => [...current, { id: `mem-${slug(email)}-${current.length + 1}`, projectId, email, role, status: 'Invited' }]);
      setUsers((current) => [...current.filter((item) => item.email !== email), { id: `u-${slug(email)}`, name: email.split('@')[0], email, status: 'Invited', role }]);
      addAudit('User invited', email);
    },
    submitApproval: (projectId, title) => {
      const approval = { id: `apv-${slug(title)}`, title, projectId, requester: 'Alice Tanaka', status: 'Pending' as ApprovalStatus };
      setApprovals((current) => [...current.filter((item) => item.id !== approval.id), approval]);
      addAudit('Approval requested', title);
      return approval;
    },
    approveRequest: (approvalId) => {
      setApprovals((current) => current.map((item) => (item.id === approvalId ? { ...item, status: 'Approved' } : item)));
      const approval = approvals.find((item) => item.id === approvalId);
      addAudit('Approval approved', approval?.title ?? approvalId);
    },
    rejectRequest: (approvalId) => {
      setApprovals((current) => current.map((item) => (item.id === approvalId ? { ...item, status: 'Rejected' } : item)));
    },
    uploadFile: (name, projectId) => {
      const file = { id: `file-${slug(name)}`, name, projectId, status: 'Draft' as DemoFileStatus, owner: 'Alice Tanaka' };
      setFiles((current) => [...current.filter((item) => item.id !== file.id), file]);
      addAudit('File uploaded', name);
      return file;
    },
    publishFile: (fileId) => {
      setFiles((current) => current.map((item) => (item.id === fileId ? { ...item, status: 'Published' } : item)));
      const file = files.find((item) => item.id === fileId);
      addAudit('File published', file?.name ?? fileId);
    },
    stopFile: (fileId) => {
      setFiles((current) => current.map((item) => (item.id === fileId ? { ...item, status: 'Stopped' } : item)));
    },
    orgName: (id) => organizations.find((item) => item.id === id)?.name ?? 'Unknown organization',
    projectName: (id) => projects.find((item) => item.id === id)?.name ?? 'Unknown project',
    userName: (id) => users.find((item) => item.id === id)?.name ?? 'Unknown owner',
    login: (email, password, remember) => {
      const account = demoAccounts.find((item) => item.email === email && item.password === password);
      if (!account) return false;
      window.sessionStorage.removeItem(authStorageKey);
      window.localStorage.removeItem(authStorageKey);
      window.sessionStorage.removeItem(legacyAuthStorageKey);
      window.localStorage.removeItem(legacyAuthStorageKey);
      const storage = remember ? window.localStorage : window.sessionStorage;
      storage.setItem(authStorageKey, account.email);
      setCurrentUser(account);
      return true;
    },
    logout: () => {
      window.sessionStorage.removeItem(authStorageKey);
      window.localStorage.removeItem(authStorageKey);
      window.sessionStorage.removeItem(legacyAuthStorageKey);
      window.localStorage.removeItem(legacyAuthStorageKey);
      setCurrentUser(null);
    },
    canAccessPath: (path) => canAccessBusinessPath(role, path),
    canWrite,
    canReview,
  }), [currentUser, isAuthenticated, role, users, organizations, projects, members, approvals, files, auditLogs, canWrite, canReview]);

  return <PlaygroundContext.Provider value={value}>{children}</PlaygroundContext.Provider>;
}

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

function PageCard({ title, testId, children }: { title: string; testId: string; children: ReactNode }) {
  const headingAliases: Record<string, string> = {
    'organization-detail-card': 'organization-detail-heading',
    'project-detail-card': 'project-detail-heading',
    'approval-detail-card': 'approval-detail-heading',
  };
  const heading = (
    <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid={`${testId}-heading`}>
      {title}
    </Typography>
  );

  return (
    <Card data-testid={testId}>
      <CardContent>
        <Stack spacing={2}>
          {headingAliases[testId] ? <Box data-testid={headingAliases[testId]}>{heading}</Box> : heading}
          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}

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
    <PageCard title="Access Denied" testId="access-denied-page">
      <Alert severity="warning">Your demo role cannot open this protected business page.</Alert>
      <Typography data-testid="access-denied-role">Role: {role ?? 'anonymous'}</Typography>
      <Button component={RouterLink} to={`${appPrefix}/dashboard`} variant="contained" data-testid="back-to-dashboard-button">
        Back to Dashboard
      </Button>
    </PageCard>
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
    <PageCard title={user.name} testId="user-detail-card">
      <Typography data-testid="user-detail-email">Email: {user.email}</Typography>
      <Typography data-testid="user-detail-status">Status: {user.status}</Typography>
      <Typography data-testid="user-detail-role">Role: {user.role}</Typography>
      <Button component={RouterLink} to="/app/system/users" startIcon={<ArrowBackIcon />} variant="outlined" data-testid="back-to-users-link">
        Back to Users
      </Button>
    </PageCard>
  );
}

export function AutomationUserNewPage() {
  return (
    <PageCard title="Invite User" testId="invite-user-page">
      <TextField label="Email" defaultValue="new.user@example.com" inputProps={{ 'data-testid': 'invite-page-email-input' }} />
      <FormControl>
        <InputLabel id="invite-page-role-label">Role</InputLabel>
        <Select labelId="invite-page-role-label" label="Role" defaultValue="Viewer" inputProps={{ 'data-testid': 'invite-page-role-select' }}>
          <MenuItem value="Viewer">Viewer</MenuItem><MenuItem value="Reviewer">Reviewer</MenuItem><MenuItem value="Admin">Admin</MenuItem>
        </Select>
      </FormControl>
      <Alert severity="info">Project invitations are tested from the project members page.</Alert>
    </PageCard>
  );
}

export function AutomationOrganizationsPage() {
  const navigate = useNavigate();
  const { organizations, addOrganization, canWrite } = usePlayground();
  const [search, setSearch] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [name, setName] = useState('');
  const [plan, setPlan] = useState('Business');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const filtered = organizations.filter((org) => org.name.toLowerCase().includes(search.toLowerCase()));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Organization Name is required');
      return;
    }
    const organization = addOrganization(name.trim(), plan);
    setError('');
    setSuccess('Organization created successfully');
    setTimeout(() => navigate(`${appPrefix}/organizations/${organization.id}`), 50);
  };
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="organizations-heading">Organizations</Typography>
        {canWrite && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setShowNewForm(true)} data-testid="new-organization-button">New Organization</Button>}
      </Stack>
      {showNewForm && (
        <PageCard title="New Organization" testId="organization-new-page">
          <Stack component="form" spacing={2} onSubmit={submit} sx={{ maxWidth: 520 }}>
            <TextField label="Organization Name" value={name} onChange={(event) => setName(event.target.value)} inputProps={{ 'data-testid': 'organization-name-input' }} />
            <FormControl>
              <InputLabel id="organization-plan-label">Plan</InputLabel>
              <Select labelId="organization-plan-label" label="Plan" value={plan} onChange={(event) => setPlan(event.target.value)} inputProps={{ 'data-testid': 'organization-plan-select' }}>
                <MenuItem value="Team">Team</MenuItem><MenuItem value="Business">Business</MenuItem><MenuItem value="Enterprise">Enterprise</MenuItem>
              </Select>
            </FormControl>
            <Box data-testid="organization-form-error">{error && <Alert severity="error">{error}</Alert>}</Box>
            <Button type="submit" variant="contained" data-testid="create-organization-button">Create Organization</Button>
            <Box data-testid="organization-success-toast" aria-live="polite">{success && <Alert severity="success">{success}</Alert>}</Box>
          </Stack>
        </PageCard>
      )}
      <TextField label="Search organizations" value={search} onChange={(event) => setSearch(event.target.value)} inputProps={{ 'data-testid': 'organization-search-input' }} sx={{ maxWidth: 360 }} />
      <TableContainer component={Paper}>
        <Table aria-label="Organizations table" data-testid="organizations-table">
          <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Plan</TableCell><TableCell>Owner</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {filtered.map((org) => (
              <TableRow key={org.id} data-testid={`organization-row-${org.id}`}>
                <TableCell>{org.name}</TableCell><TableCell>{org.plan}</TableCell><TableCell>{org.owner}</TableCell>
                <TableCell><Button component={RouterLink} to={`/app/organizations/${org.id}`} data-testid={`organization-detail-link-${org.id}`}>Detail</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export function AutomationOrganizationNewPage() {
  const navigate = useNavigate();
  const { addOrganization } = usePlayground();
  const [name, setName] = useState('');
  const [plan, setPlan] = useState('Business');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Organization Name is required');
      return;
    }
    const organization = addOrganization(name.trim(), plan);
    setError('');
    setSuccess('Organization created successfully');
    setTimeout(() => navigate(`/app/organizations/${organization.id}`), 50);
  };
  return (
    <PageCard title="New Organization" testId="organization-new-page">
      <Stack component="form" spacing={2} onSubmit={submit} sx={{ maxWidth: 520 }}>
        <TextField label="Organization Name" value={name} onChange={(event) => setName(event.target.value)} inputProps={{ 'data-testid': 'organization-name-input' }} />
        <FormControl>
          <InputLabel id="organization-plan-label">Plan</InputLabel>
          <Select labelId="organization-plan-label" label="Plan" value={plan} onChange={(event) => setPlan(event.target.value)} inputProps={{ 'data-testid': 'organization-plan-select' }}>
            <MenuItem value="Team">Team</MenuItem><MenuItem value="Business">Business</MenuItem><MenuItem value="Enterprise">Enterprise</MenuItem>
          </Select>
        </FormControl>
        <Box data-testid="organization-form-error">{error && <Alert severity="error">{error}</Alert>}</Box>
        <Button type="submit" variant="contained" data-testid="create-organization-button">Create Organization</Button>
        <Box data-testid="organization-success-toast" aria-live="polite">{success && <Alert severity="success">{success}</Alert>}</Box>
      </Stack>
    </PageCard>
  );
}

export function AutomationOrganizationDetailPage() {
  const { orgId } = useParams();
  const { organizations, projects, orgName, canWrite } = usePlayground();
  const org = organizations.find((item) => item.id === orgId) ?? organizations[0];
  const orgProjects = projects.filter((project) => project.organizationId === org.id);
  return (
    <PageCard title={org.name} testId="organization-detail-card">
      <Typography data-testid="organization-detail-plan">Plan: {org.plan}</Typography>
      <Typography data-testid="organization-detail-owner">Owner: {org.owner}</Typography>
      {canWrite && <Button component={RouterLink} to={`${appPrefix}/projects/new?organizationId=${org.id}`} variant="contained" startIcon={<AddIcon />} data-testid="create-project-from-org-button">Create Project</Button>}
      <TableContainer component={Paper}>
        <Table aria-label={`Projects for ${orgName(org.id)}`} data-testid="organization-projects-table">
          <TableHead><TableRow><TableCell>Project</TableCell><TableCell>Status</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {orgProjects.map((project) => (
              <TableRow key={project.id}><TableCell>{project.name}</TableCell><TableCell>{project.status}</TableCell><TableCell><Button component={RouterLink} to={`/app/projects/${project.id}`}>Detail</Button></TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Button component={RouterLink} to="/app/organizations" startIcon={<ArrowBackIcon />} variant="outlined" data-testid="back-to-organizations-link">Back to Organizations</Button>
    </PageCard>
  );
}

export function AutomationProjectsPage() {
  const { projects, orgName, canWrite } = usePlayground();
  const [search, setSearch] = useState('');
  const filtered = projects.filter((project) => project.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="projects-heading">Projects</Typography>
        {canWrite && <Button component={RouterLink} to={`${appPrefix}/projects/new`} variant="contained" startIcon={<AddIcon />} data-testid="new-project-button">New Project</Button>}
      </Stack>
      <TextField label="Search projects" value={search} onChange={(event) => setSearch(event.target.value)} inputProps={{ 'data-testid': 'project-search-input' }} sx={{ maxWidth: 360 }} />
      <TableContainer component={Paper}>
        <Table aria-label="Projects table" data-testid="projects-table">
          <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Organization</TableCell><TableCell>Status</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {filtered.map((project) => (
              <TableRow key={project.id} data-testid={`project-row-${project.id}`}>
                <TableCell>{project.name}</TableCell><TableCell>{orgName(project.organizationId)}</TableCell><TableCell>{project.status}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Button component={RouterLink} to={`/app/projects/${project.id}`} data-testid={`project-detail-link-${project.id}`}>Detail</Button>
                    {/* This intentionally ambiguous element is used to test low-confidence selector detection. */}
                    <Button>Open</Button>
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

export function AutomationProjectNewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { organizations, users, addProject } = usePlayground();
  const [name, setName] = useState('');
  const [organizationId, setOrganizationId] = useState(searchParams.get('organizationId') || organizations[0]?.id || '');
  const [ownerId, setOwnerId] = useState(users[0]?.id ?? '');
  const [success, setSuccess] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    const project = addProject(name.trim(), organizationId, ownerId);
    setSuccess('Project created successfully');
    setTimeout(() => navigate(`/app/projects/${project.id}`), 50);
  };
  return (
    <PageCard title="New Project" testId="project-new-page">
      <Stack component="form" spacing={2} onSubmit={submit} sx={{ maxWidth: 520 }}>
        <TextField label="Project Name" value={name} onChange={(event) => setName(event.target.value)} inputProps={{ 'data-testid': 'project-name-input' }} />
        <FormControl>
          <InputLabel id="project-organization-label">Organization</InputLabel>
          <Select labelId="project-organization-label" label="Organization" value={organizationId} onChange={(event) => setOrganizationId(event.target.value)} inputProps={{ 'data-testid': 'project-organization-select' }}>
            {organizations.map((org) => <MenuItem key={org.id} value={org.id}>{org.name}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl>
          <InputLabel id="project-owner-label">Owner</InputLabel>
          <Select labelId="project-owner-label" label="Owner" value={ownerId} onChange={(event) => setOwnerId(event.target.value)} inputProps={{ 'data-testid': 'project-owner-select' }}>
            {users.map((user) => <MenuItem key={user.id} value={user.id}>{user.name}</MenuItem>)}
          </Select>
        </FormControl>
        <Button type="submit" variant="contained" data-testid="create-project-button">Create Project</Button>
        <Box data-testid="project-success-toast" aria-live="polite">{success && <Alert severity="success">{success}</Alert>}</Box>
      </Stack>
    </PageCard>
  );
}

export function AutomationProjectDetailPage() {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { projects, orgName, submitApproval, canWrite } = usePlayground();
  const project = projects.find((item) => item.id === projectId) ?? projects[0];
  const requestApproval = () => {
    const approval = submitApproval(project.id, `Approve ${project.name}`);
    navigate(`${appPrefix}/approvals/${approval.id}`);
  };
  return (
    <PageCard title={project.name} testId="project-detail-card">
      <Typography data-testid="project-detail-organization">Organization: {orgName(project.organizationId)}</Typography>
      <Chip label={project.status} color="success" data-testid="project-status-badge" sx={{ width: 'fit-content' }} />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1}>
        {canWrite && <Button component={RouterLink} to={`${appPrefix}/projects/${project.id}/members`} variant="contained" data-testid="manage-members-button">Manage Members</Button>}
        {canWrite && <Button variant="outlined" onClick={requestApproval} data-testid="submit-approval-request-button">Submit Approval Request</Button>}
        {canWrite && <Button component={RouterLink} to={`${appPrefix}/files/upload?projectId=${project.id}`} variant="outlined" data-testid="upload-file-button">Upload File</Button>}
        <Button component={RouterLink} to={`${appPrefix}/audit-logs`} variant="text" data-testid="project-audit-log-link">Audit Log</Button>
      </Stack>
      <Button component={RouterLink} to="/app/projects" startIcon={<ArrowBackIcon />} variant="outlined" data-testid="back-to-projects-link">Back to Projects</Button>
    </PageCard>
  );
}

export function AutomationProjectMembersPage() {
  const { projectId } = useParams();
  const { members, inviteMember } = usePlayground();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Reviewer');
  const [message, setMessage] = useState('');
  const projectMembers = members.filter((member) => member.projectId === projectId);
  const sendInvitation = () => {
    if (!projectId || !email.trim()) return;
    inviteMember(projectId, email.trim(), role);
    setMessage('Invitation sent successfully');
    setOpen(false);
  };
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="project-members-heading">Project Members</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)} data-testid="invite-user-button">Invite User</Button>
      </Stack>
      <Box data-testid="invite-success-toast" aria-live="polite">{message && <Alert severity="success">{message}</Alert>}</Box>
      <TableContainer component={Paper}>
        <Table aria-label="Project members table" data-testid="project-members-table">
          <TableHead><TableRow><TableCell>Email</TableCell><TableCell>Role</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
          <TableBody>
            {projectMembers.map((member) => <TableRow key={member.id}><TableCell>{member.email}</TableCell><TableCell>{member.role}</TableCell><TableCell>{member.status}</TableCell></TableRow>)}
          </TableBody>
        </Table>
      </TableContainer>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="invite-user-dialog-title">
        <DialogTitle id="invite-user-dialog-title">
          Invite User
          <IconButton aria-label="Close invitation modal" onClick={() => setOpen(false)} sx={{ position: 'absolute', right: 8, top: 8 }}><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2, minWidth: 360 }}>
          <TextField label="Email" value={email} onChange={(event) => setEmail(event.target.value)} inputProps={{ 'data-testid': 'invite-email-input' }} />
          <FormControl>
            <InputLabel id="invite-role-label">Role</InputLabel>
            <Select labelId="invite-role-label" label="Role" value={role} onChange={(event) => setRole(event.target.value)} inputProps={{ 'data-testid': 'invite-role-select' }}>
              <MenuItem value="Reviewer">Reviewer</MenuItem><MenuItem value="Editor">Editor</MenuItem><MenuItem value="Viewer">Viewer</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} data-testid="invite-cancel-button">Cancel</Button>
          <Button variant="contained" onClick={sendInvitation} data-testid="send-invitation-button">Send Invitation</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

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
    <PageCard title={approval.title} testId="approval-detail-card">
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
    </PageCard>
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
    <PageCard title="Upload File" testId="file-upload-page">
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
    </PageCard>
  );
}

export function AutomationNotificationsPage() {
  return (
    <PageCard title="Notifications" testId="notifications-page">
      {['Invitation sent to qa.reviewer@example.com', 'Approval waiting for review', 'Regression Suite Setup published'].map((message, index) => (
        <Alert key={message} severity={index === 1 ? 'warning' : 'info'} data-testid={`notification-${index + 1}`}>{message}</Alert>
      ))}
    </PageCard>
  );
}

export function AutomationSystemPage() {
  return (
    <PageCard title="System" testId="system-page">
      <Button component={RouterLink} to={`${appPrefix}/system/users`} variant="outlined" data-testid="system-users-link">Users</Button>
      <Button component={RouterLink} to={`${appPrefix}/system/settings`} variant="outlined" data-testid="system-settings-link">Settings</Button>
    </PageCard>
  );
}

export function AutomationReportsPage() {
  return (
    <PageCard title="Reports" testId="reports-page">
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
    </PageCard>
  );
}

export function AutomationPublicFilesPage() {
  return (
    <PageCard title="Public Files" testId="public-files-page">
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
    </PageCard>
  );
}

export function AutomationHelpPage() {
  return (
    <PageCard title="Help" testId="help-page">
      <Typography>Use the public pages for selector experiments. Use demo login only for protected business workflow pages under /app.</Typography>
      <Alert severity="info">Public pages include Backlog2Redmine, Demo Effects, forms, modal, icon buttons, public files, and this help page.</Alert>
    </PageCard>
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
    <PageCard title="Forms" testId="forms-page">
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
    </PageCard>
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
    <PageCard title="Settings" testId="settings-page">
      <FormControlLabel control={<Switch defaultChecked data-testid="settings-auto-save-switch" />} label="Enable auto save" />
      <FormControlLabel control={<Switch data-testid="settings-selector-review-switch" />} label="Require selector review" />
      <FormControlLabel control={<Switch defaultChecked data-testid="settings-draft-generation-switch" />} label="Enable local draft generation" />
      <Stack direction="row" spacing={1}>
        <Button variant="contained" startIcon={<SaveIcon />} onClick={() => setMessage('Settings saved successfully')} data-testid="settings-save-button">Save Settings</Button>
        <Button variant="outlined" startIcon={<SettingsIcon />} onClick={() => setMessage('Settings reset successfully')} data-testid="settings-reset-button">Reset</Button>
      </Stack>
      <Box data-testid="settings-message" aria-live="polite">{message && <Alert severity="success">{message}</Alert>}</Box>
    </PageCard>
  );
}

export function AutomationTestReportGuidePage() {
  return (
    <PageCard title="Test Report Guide" testId="test-report-guide-page">
      <Typography>Run <strong>npm run test:e2e</strong> from <strong>platform-frontend</strong> to generate a local Playwright HTML report.</Typography>
      <Typography>Open it with <strong>npm run test:e2e:report</strong>. Screenshots, videos, and traces are local artifacts used to debug failed selectors and timing.</Typography>
      <Typography>Allure is intentionally optional for this playground; add <strong>allure-playwright</strong> only when the team wants a richer local report.</Typography>
      <Divider />
      <Stack component="ol" spacing={0.5} sx={{ m: 0, pl: 3 }} data-testid="test-report-guide-flow-list">
        <li>Bulk scan static routes with <strong>examples/automation-playground/routes.csv</strong>.</li>
        <li>Guided scan only the invite modal, approval confirm modal, file action state, and validation error state.</li>
        <li>Import testcase CSVs, generate drafts, run Playwright, then review the HTML report.</li>
      </Stack>
    </PageCard>
  );
}

