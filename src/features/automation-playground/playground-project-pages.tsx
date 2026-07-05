import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, IconButton, InputLabel, MenuItem, Paper, Select, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import {
  Add as AddIcon, ArrowBack as ArrowBackIcon, Close as CloseIcon,
} from '@mui/icons-material';
import { appPrefix, usePlayground } from './playground-context';
import { PlaygroundPageCard } from './playground-page-card';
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
        <PlaygroundPageCard title="New Organization" testId="organization-new-page">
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
        </PlaygroundPageCard>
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
    <PlaygroundPageCard title="New Organization" testId="organization-new-page">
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
    </PlaygroundPageCard>
  );
}

export function AutomationOrganizationDetailPage() {
  const { orgId } = useParams();
  const { organizations, projects, orgName, canWrite } = usePlayground();
  const org = organizations.find((item) => item.id === orgId) ?? organizations[0];
  const orgProjects = projects.filter((project) => project.organizationId === org.id);
  return (
    <PlaygroundPageCard title={org.name} testId="organization-detail-card">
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
    </PlaygroundPageCard>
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
    <PlaygroundPageCard title="New Project" testId="project-new-page">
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
    </PlaygroundPageCard>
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
    <PlaygroundPageCard title={project.name} testId="project-detail-card">
      <Typography data-testid="project-detail-organization">Organization: {orgName(project.organizationId)}</Typography>
      <Chip label={project.status} color="success" data-testid="project-status-badge" sx={{ width: 'fit-content' }} />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1}>
        {canWrite && <Button component={RouterLink} to={`${appPrefix}/projects/${project.id}/members`} variant="contained" data-testid="manage-members-button">Manage Members</Button>}
        {canWrite && <Button variant="outlined" onClick={requestApproval} data-testid="submit-approval-request-button">Submit Approval Request</Button>}
        {canWrite && <Button component={RouterLink} to={`${appPrefix}/files/upload?projectId=${project.id}`} variant="outlined" data-testid="upload-file-button">Upload File</Button>}
        <Button component={RouterLink} to={`${appPrefix}/audit-logs`} variant="text" data-testid="project-audit-log-link">Audit Log</Button>
      </Stack>
      <Button component={RouterLink} to="/app/projects" startIcon={<ArrowBackIcon />} variant="outlined" data-testid="back-to-projects-link">Back to Projects</Button>
    </PlaygroundPageCard>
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

