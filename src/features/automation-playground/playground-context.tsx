import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type UserStatus = 'Active' | 'Invited' | 'Suspended';
export type PlaygroundUser = { id: string; name: string; email: string; status: UserStatus; role: string };
type Organization = { id: string; name: string; plan: string; owner: string };
type Project = { id: string; name: string; organizationId: string; ownerId: string; status: string };
type ProjectMember = { id: string; projectId: string; email: string; role: string; status: string };
type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';
type Approval = { id: string; title: string; projectId: string; requester: string; status: ApprovalStatus };
type DemoFileStatus = 'Draft' | 'Published' | 'Stopped';
type DemoFile = { id: string; name: string; projectId: string; status: DemoFileStatus; owner: string };
type AuditLog = { id: string; time: string; action: string; target: string };
type DemoRole = 'system_admin' | 'org_admin' | 'reviewer' | 'viewer';
export type DemoAccount = { email: string; password: string; name: string; role: DemoRole; organizationId?: string };

const adminEmail = 'admin@example.com';
const adminPassword = 'Password123';
const authStorageKey = 'qaLab.demoAuth';
const legacyAuthStorageKey = 'automationPlayground.demoAuth';
export const appPrefix = '/app';

export const demoAccounts: DemoAccount[] = [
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

export function slug(value: string) {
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

export function usePlayground() {
  const state = useContext(PlaygroundContext);
  if (!state) throw new Error('QA Lab state is missing');
  return state;
}

export function AutomationPlaygroundProvider({ children }: { children: ReactNode }) {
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
