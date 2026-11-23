import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmDialog } from '@/components/ui';
import { semantic } from '@/lib/design-tokens';
import { api, getApiErrorMessage } from '@/services/api';
import {
  CreateUserDialog,
  type CreateUserFormState,
} from '../components/users/CreateUserDialog';
import {
  EditUserDialog,
  type EditUserFormState,
} from '../components/users/EditUserDialog';
import { UsersTable } from '../components/users/UsersTable';

export interface AdminUserItem {
  id: string;
  username: string;
  email: string | null;
  display_name: string | null;
  role: string;
  permissions_json: string[];
  is_active: boolean;
  starter_claimed: boolean;
  pet_count: number;
  source: 'system' | 'player';
  created_at: string | null;
  last_login_at: string | null;
}

export interface RoleItem {
  id: number;
  code: string;
  name: string;
  description: string | null;
  permissions_json: string[];
  is_system: boolean;
}

const DEFAULT_CREATE_FORM: CreateUserFormState = {
  username: '',
  email: '',
  display_name: '',
  password: '',
  role: 'member',
};

const DEFAULT_EDIT_FORM: EditUserFormState = {
  display_name: '',
  email: '',
  role: 'member',
  is_active: true,
  password: '',
};

export function AiHubUsersPage() {
  const theme = useTheme();
  const mode = theme.palette.mode;
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState<AdminUserItem | null>(null);
  const [resetConfirmUser, setResetConfirmUser] = useState<AdminUserItem | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<AdminUserItem | null>(null);
  const [actionAlert, setActionAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserFormState>(DEFAULT_CREATE_FORM);
  const [editForm, setEditForm] = useState<EditUserFormState>(DEFAULT_EDIT_FORM);

  const usersQuery = useQuery<AdminUserItem[]>({
    queryKey: ['ai-hub', 'users'],
    queryFn: async () => {
      const res = await api.get('/ai-hub/users');
      return res.data;
    },
  });

  const rolesQuery = useQuery<RoleItem[]>({
    queryKey: ['ai-hub', 'roles'],
    queryFn: async () => {
      const res = await api.get('/ai-hub/roles');
      return res.data;
    },
  });

  const availableRoles =
    rolesQuery.data && rolesQuery.data.length > 0
      ? rolesQuery.data
      : [
          { code: 'admin', name: 'Admin', description: 'Quản trị viên', is_system: true, permissions_json: ['*'] },
          { code: 'developer', name: 'Developer', description: 'Nhà phát triển', is_system: true, permissions_json: [] },
          { code: 'member', name: 'Member', description: 'Thành viên / Game thủ', is_system: true, permissions_json: [] },
        ];

  const createMutation = useMutation({
    mutationFn: async (payload: CreateUserFormState) => {
      const res = await api.post('/ai-hub/users', payload);
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-hub', 'users'] });
      setCreateDialogOpen(false);
      setCreateForm(DEFAULT_CREATE_FORM);
      setActionAlert({ type: 'success', text: 'Đã tạo người dùng.' });
    },
    onError: (err) => {
      setActionAlert({ type: 'error', text: getApiErrorMessage(err, 'Không thể tạo người dùng.') });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: EditUserFormState }) => {
      const body: Record<string, unknown> = {
        display_name: payload.display_name,
        email: payload.email,
        role: payload.role,
        is_active: payload.is_active,
      };
      if (payload.password.trim().length > 0) {
        body.password = payload.password.trim();
      }
      const res = await api.patch(`/ai-hub/users/${id}`, body);
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-hub', 'users'] });
      setEditUser(null);
      setActionAlert({ type: 'success', text: 'Đã cập nhật người dùng.' });
    },
    onError: (err) => {
      setActionAlert({ type: 'error', text: getApiErrorMessage(err, 'Không thể cập nhật người dùng.') });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/ai-hub/users/${id}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-hub', 'users'] });
      setDeleteConfirmUser(null);
      setActionAlert({ type: 'success', text: 'Đã xóa người dùng.' });
    },
    onError: (err) => {
      setActionAlert({ type: 'error', text: getApiErrorMessage(err, 'Không thể xóa người dùng.') });
    },
  });

  const resetGameMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/ai-hub/users/${id}/reset-game`);
      return res.data;
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['ai-hub', 'users'] });
      setResetConfirmUser(null);
      setActionAlert({ type: 'success', text: data.message || 'Đã reset tiến trình game.' });
    },
    onError: (err) => {
      setActionAlert({ type: 'error', text: getApiErrorMessage(err, 'Không thể reset game.') });
    },
  });

  const handleOpenEdit = (user: AdminUserItem) => {
    setEditUser(user);
    setEditForm({
      display_name: user.display_name || user.username,
      email: user.email || '',
      role: user.role || 'member',
      is_active: user.is_active,
      password: '',
    });
  };

  const allUsers = usersQuery.data || [];
  const totalUsersCount = allUsers.length;
  const adminUsersCount = allUsers.filter((u) => {
    const r = u.role.toLowerCase();
    return r === 'admin' || r === 'owner';
  }).length;
  const memberUsersCount = allUsers.filter((u) => u.role.toLowerCase() === 'member').length;

  const filteredUsers = allUsers.filter((u) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      u.username.toLowerCase().includes(q) ||
      Boolean(u.email && u.email.toLowerCase().includes(q)) ||
      Boolean(u.display_name && u.display_name.toLowerCase().includes(q));
    const matchesRole = roleFilter === 'ALL' || u.role.toLowerCase() === roleFilter.toLowerCase();
    return matchesSearch && matchesRole;
  });

  const adminTone = semantic('error', mode);
  const memberTone = semantic('success', mode);

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5, flexWrap: 'wrap' }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="h5" component="h1" fontWeight={850} sx={{ letterSpacing: '-0.02em' }}>
            Người dùng
          </Typography>
          <Chip
            size="small"
            clickable
            onClick={() => setRoleFilter('ALL')}
            label={`Tổng: ${totalUsersCount}`}
            color={roleFilter === 'ALL' ? 'primary' : 'default'}
            variant={roleFilter === 'ALL' ? 'filled' : 'outlined'}
            sx={{ fontWeight: 700, fontSize: '0.74rem' }}
          />
          <Chip
            size="small"
            clickable
            onClick={() => setRoleFilter(roleFilter === 'admin' ? 'ALL' : 'admin')}
            label={`Quản trị: ${adminUsersCount}`}
            sx={{
              fontWeight: 700,
              fontSize: '0.74rem',
              bgcolor: adminTone.bg,
              color: adminTone.text,
              border: `1px solid ${adminTone.border}`,
            }}
          />
          <Chip
            size="small"
            clickable
            onClick={() => setRoleFilter(roleFilter === 'member' ? 'ALL' : 'member')}
            label={`Thành viên: ${memberUsersCount}`}
            sx={{
              fontWeight: 700,
              fontSize: '0.74rem',
              bgcolor: memberTone.bg,
              color: memberTone.text,
              border: `1px solid ${memberTone.border}`,
            }}
          />
        </Stack>

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={() => void usersQuery.refetch()}
            disabled={usersQuery.isFetching}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            Làm mới
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialogOpen(true)}
            sx={{ fontWeight: 700, borderRadius: '10px', textTransform: 'none' }}
          >
            Thêm người dùng
          </Button>
        </Box>
      </Box>

      {actionAlert && (
        <Alert severity={actionAlert.type} onClose={() => setActionAlert(null)} sx={{ borderRadius: 2 }}>
          {actionAlert.text}
        </Alert>
      )}

      <Card variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Box
          sx={{
            p: 1.5,
            display: 'flex',
            gap: 1.5,
            flexWrap: 'wrap',
            alignItems: 'center',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <TextField
            size="small"
            placeholder="Tìm tên, username hoặc email"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            inputProps={{ 'aria-label': 'Tìm người dùng' }}
            InputProps={{
              startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
            }}
            sx={{ flex: 1, minWidth: { xs: '100%', sm: 220 } }}
          />
          <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 160 } }}>
            <InputLabel id="ai-hub-users-role-filter-label">Vai trò</InputLabel>
            <Select
              labelId="ai-hub-users-role-filter-label"
              value={roleFilter}
              label="Vai trò"
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <MenuItem value="ALL">Tất cả vai trò</MenuItem>
              {availableRoles.map((r) => (
                <MenuItem key={r.code} value={r.code}>
                  {r.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <UsersTable
          users={filteredUsers}
          loading={usersQuery.isLoading}
          error={usersQuery.isError}
          onRetry={() => void usersQuery.refetch()}
          onEdit={handleOpenEdit}
          onResetGame={setResetConfirmUser}
          onDelete={setDeleteConfirmUser}
        />
      </Card>

      <CreateUserDialog
        open={createDialogOpen}
        form={createForm}
        roles={availableRoles}
        saving={createMutation.isPending}
        onChange={setCreateForm}
        onClose={() => setCreateDialogOpen(false)}
        onSubmit={() => createMutation.mutate(createForm)}
      />

      <EditUserDialog
        open={Boolean(editUser)}
        username={editUser?.username}
        form={editForm}
        roles={availableRoles}
        saving={updateMutation.isPending}
        onChange={setEditForm}
        onClose={() => setEditUser(null)}
        onSubmit={() => {
          if (editUser) {
            updateMutation.mutate({ id: editUser.id, payload: editForm });
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(resetConfirmUser)}
        title="Reset tiến trình game?"
        description={`Xóa thú và tiến trình hiện tại của @${resetConfirmUser?.username ?? ''} để bắt đầu lại?`}
        confirmLabel="Reset game"
        loading={resetGameMutation.isPending}
        onConfirm={() => {
          if (resetConfirmUser) resetGameMutation.mutate(resetConfirmUser.id);
        }}
        onClose={() => setResetConfirmUser(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteConfirmUser)}
        title="Xóa tài khoản?"
        description={`Xóa vĩnh viễn tài khoản @${deleteConfirmUser?.username ?? ''} và dữ liệu liên quan.`}
        confirmLabel="Xóa tài khoản"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteConfirmUser) deleteMutation.mutate(deleteConfirmUser.id);
        }}
        onClose={() => setDeleteConfirmUser(null)}
      />
    </Stack>
  );
}

export default AiHubUsersPage;
