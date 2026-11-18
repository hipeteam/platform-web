import React, { useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  InputAdornment,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  DeleteOutline as DeleteIcon,
  EditOutlined as EditIcon,
  Refresh as RefreshIcon,
  RestartAlt as ResetGameIcon,
  Search as SearchIcon,
  Pets as PetsIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorMessage } from '@/services/api';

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

export function AiHubUsersPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Modals state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState<AdminUserItem | null>(null);
  const [resetConfirmUser, setResetConfirmUser] = useState<AdminUserItem | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<AdminUserItem | null>(null);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [actionAlert, setActionAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form drafts
  const [createForm, setCreateForm] = useState({
    username: '',
    email: '',
    display_name: '',
    password: '',
    role: 'member',
  });

  const [editForm, setEditForm] = useState({
    display_name: '',
    email: '',
    role: 'member',
    is_active: true,
    password: '',
  });

  // Query users
  const usersQuery = useQuery<AdminUserItem[]>({
    queryKey: ['ai-hub', 'users'],
    queryFn: async () => {
      const res = await api.get('/ai-hub/users');
      return res.data;
    },
  });

  // Query roles
  const rolesQuery = useQuery<RoleItem[]>({
    queryKey: ['ai-hub', 'roles'],
    queryFn: async () => {
      const res = await api.get('/ai-hub/roles');
      return res.data;
    },
  });
  const availableRoles = rolesQuery.data && rolesQuery.data.length > 0
    ? rolesQuery.data
    : [
        { code: 'admin', name: 'Admin', description: 'Quản trị viên', is_system: true, permissions_json: ['*'] },
        { code: 'developer', name: 'Developer', description: 'Nhà phát triển', is_system: true, permissions_json: [] },
        { code: 'member', name: 'Member', description: 'Thành viên / Game thủ', is_system: true, permissions_json: [] },
      ];

  // Create User Mutation
  const createMutation = useMutation({
    mutationFn: async (payload: typeof createForm) => {
      const res = await api.post('/ai-hub/users', payload);
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-hub', 'users'] });
      setCreateDialogOpen(false);
      setCreateForm({ username: '', email: '', display_name: '', password: '', role: 'member' });
      setActionAlert({ type: 'success', text: 'Đã tạo người dùng.' });
    },
    onError: (err) => {
      setActionAlert({ type: 'error', text: getApiErrorMessage(err, 'Không thể tạo người dùng.') });
    },
  });

  // Update User Mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: typeof editForm }) => {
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

  // Delete User Mutation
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

  // Reset Game Mutation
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
    const matchesSearch =
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.display_name && u.display_name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRole = roleFilter === 'ALL' || u.role.toLowerCase() === roleFilter.toLowerCase();
    return matchesSearch && matchesRole;
  });

  return (
    <Stack spacing={2}>
      {/* Compact Header with inline stat chips */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5, flexWrap: 'wrap' }}>
        <Box>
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
                bgcolor: roleFilter === 'admin' ? 'rgba(239, 68, 68, 0.22)' : 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                border: '1px solid rgba(239, 68, 68, 0.35)',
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
                bgcolor: roleFilter === 'member' ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.1)',
                color: '#10b981',
                border: '1px solid rgba(16, 185, 129, 0.35)',
              }}
            />
          </Stack>
        </Box>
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
            sx={{
              fontWeight: 700,
              borderRadius: '10px',
              textTransform: 'none',
            }}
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

      {/* Unified Users Table Card (Toolbar + Table) */}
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
            InputProps={{
              startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
            }}
            sx={{ flex: 1, minWidth: { xs: '100%', sm: 220 } }}
          />
          <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 160 } }}>
            <InputLabel>Vai trò</InputLabel>
            <Select value={roleFilter} label="Vai trò" onChange={(e) => setRoleFilter(e.target.value)}>
              <MenuItem value="ALL">Tất cả vai trò</MenuItem>
              {availableRoles.map((r) => (
                <MenuItem key={r.code} value={r.code}>
                  {r.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table size="small">
          <TableHead sx={{ bgcolor: 'rgba(255, 255, 255, 0.02)' }}>
            <TableRow>
          <TableCell sx={{ fontWeight: 800 }}>Người dùng</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Vai trò</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Game</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Trạng thái</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Ngày tạo / đăng nhập</TableCell>
              <TableCell align="right" sx={{ fontWeight: 800 }}>Thao tác</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {usersQuery.isLoading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Đang tải người dùng…</Typography>
                </TableCell>
              </TableRow>
            ) : usersQuery.isError ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                  <Alert
                    severity="error"
                    sx={{ justifyContent: 'center' }}
                    action={
                      <Button size="small" color="inherit" onClick={() => void usersQuery.refetch()}>
                        Thử lại
                      </Button>
                    }
                  >
                    Không thể tải danh sách người dùng.
                  </Alert>
                </TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Không tìm thấy người dùng.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => {
                const roleLower = user.role.toLowerCase();
                const roleColor =
                  roleLower === 'admin' || roleLower === 'owner'
                    ? '#ef4444'
                    : roleLower === 'developer'
                      ? '#38bdf8'
                      : '#10b981';
                const isRootAdmin = user.username.toLowerCase() === 'admin' || user.id === '1';

                return (
                  <TableRow key={user.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar
                          sx={{
                            width: 38,
                            height: 38,
                            fontSize: '0.85rem',
                            fontWeight: 800,
                            bgcolor: `${roleColor}25`,
                            color: roleColor,
                            border: `1px solid ${roleColor}60`,
                          }}
                        >
                          {(user.display_name || user.username).slice(0, 2).toUpperCase()}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography fontWeight={700} noWrap>
                            {user.display_name || user.username}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block" noWrap>
                            @{user.username} {user.email ? `• ${user.email}` : ''}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={user.role.toUpperCase()}
                        sx={{
                          fontWeight: 800,
                          fontSize: '0.7rem',
                          bgcolor: `${roleColor}18`,
                          color: roleColor,
                          border: `1px solid ${roleColor}40`,
                        }}
                      />
                    </TableCell>

                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PetsIcon fontSize="small" sx={{ color: '#8b5cf6' }} />
                        <Typography variant="body2" fontWeight={700}>
                          {user.pet_count} thú
                        </Typography>
                        <Chip
                          size="small"
                          label={user.starter_claimed ? 'Đã nhận thú đầu game' : 'Chưa nhận'}
                          color={user.starter_claimed ? 'success' : 'default'}
                          sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                        />
                      </Box>
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={user.is_active ? 'Hoạt động' : 'Đã khóa'}
                        color={user.is_active ? 'success' : 'error'}
                        variant="outlined"
                        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                      />
                    </TableCell>

                    <TableCell>
                      <Typography variant="caption" display="block">
                        Tạo: {user.created_at ? new Date(user.created_at).toLocaleDateString('vi-VN') : '—'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Đăng nhập: {user.last_login_at ? new Date(user.last_login_at).toLocaleDateString('vi-VN') : 'Chưa'}
                      </Typography>
                    </TableCell>

                    <TableCell align="right">
                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                        <Tooltip title="Sửa tài khoản và vai trò" arrow>
                          <IconButton size="small" onClick={() => handleOpenEdit(user)} sx={{ color: '#38bdf8' }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Reset dữ liệu game về tân thủ" arrow>
                          <IconButton
                            size="small"
                            onClick={() => setResetConfirmUser(user)}
                            sx={{ color: '#f59e0b' }}
                          >
                            <ResetGameIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        {!isRootAdmin && (
                          <Tooltip title="Xóa tài khoản" arrow>
                            <IconButton
                              size="small"
                              onClick={() => setDeleteConfirmUser(user)}
                              sx={{ color: '#ef4444' }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        </TableContainer>
      </Card>

      {/* Dialog: Create User */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '20px', p: 1 } }}
      >
        <DialogTitle fontWeight={850} sx={{ fontSize: '1.25rem', pb: 1 }}>Tạo người dùng</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            <TextField
              label="Tên đăng nhập"
              size="small"
              required
              value={createForm.username}
              onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
              helperText="3-32 ký tự chữ thường, chữ số, gạch dưới"
            />
            <TextField
              label="Tên hiển thị"
              size="small"
              required
              value={createForm.display_name}
              onChange={(e) => setCreateForm({ ...createForm, display_name: e.target.value })}
            />
            <TextField
              label="Email"
              type="email"
              size="small"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
            />
            <TextField
              label="Mật khẩu khởi tạo"
              type={showCreatePassword ? 'text' : 'password'}
              size="small"
              required
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              helperText="Tối thiểu 8 ký tự, có cả chữ và số"
              InputProps={{ endAdornment: <InputAdornment position="end"><IconButton edge="end" aria-label={showCreatePassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowCreatePassword((value) => !value)}>{showCreatePassword ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment> }}
            />
            <FormControl size="small">
              <InputLabel>Vai trò</InputLabel>
              <Select
                value={createForm.role}
                label="Vai trò"
                onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
              >
                {availableRoles.map((r) => (
                  <MenuItem key={r.code} value={r.code}>
                    {r.name} {r.description ? `(${r.description})` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button onClick={() => setCreateDialogOpen(false)}>Hủy</Button>
          <Button
            variant="contained"
            disabled={createMutation.isPending || !createForm.username || !createForm.password}
            onClick={() => createMutation.mutate(createForm)}
            sx={{
              background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
              fontWeight: 800,
              borderRadius: '10px',
              px: 2.5,
            }}
          >
            {createMutation.isPending ? 'Đang tạo…' : 'Tạo người dùng'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: Edit User */}
      <Dialog
        open={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '20px', p: 1 } }}
      >
        <DialogTitle fontWeight={850} sx={{ fontSize: '1.25rem', pb: 1 }}>
          Sửa người dùng · @{editUser?.username}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            <TextField
              label="Tên hiển thị"
              size="small"
              value={editForm.display_name}
              onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
            />
            <TextField
              label="Email"
              type="email"
              size="small"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            />
            <FormControl size="small">
              <InputLabel>Vai trò</InputLabel>
              <Select
                value={editForm.role}
                label="Vai trò"
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
              >
                {availableRoles.map((r) => (
                  <MenuItem key={r.code} value={r.code}>
                    {r.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small">
              <InputLabel>Trạng thái</InputLabel>
              <Select
                value={editForm.is_active ? 'active' : 'disabled'}
                label="Trạng thái"
                onChange={(e) => setEditForm({ ...editForm, is_active: e.target.value === 'active' })}
              >
                <MenuItem value="active">Hoạt động (Active)</MenuItem>
                <MenuItem value="disabled">Khóa tài khoản (Disabled)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Mật khẩu mới (không bắt buộc)"
              type={showEditPassword ? 'text' : 'password'}
              size="small"
              value={editForm.password}
              onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              helperText="Để trống nếu giữ mật khẩu hiện tại"
              InputProps={{ endAdornment: <InputAdornment position="end"><IconButton edge="end" aria-label={showEditPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowEditPassword((value) => !value)}>{showEditPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment> }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button onClick={() => setEditUser(null)}>Hủy</Button>
          <Button
            variant="contained"
            disabled={updateMutation.isPending}
            onClick={() => {
              if (editUser) {
                updateMutation.mutate({ id: editUser.id, payload: editForm });
              }
            }}
            sx={{
              background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
              fontWeight: 800,
              borderRadius: '10px',
              px: 2.5,
            }}
          >
            {updateMutation.isPending ? 'Đang lưu…' : 'Lưu'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: Confirm Reset Game */}
      <Dialog
        open={Boolean(resetConfirmUser)}
        onClose={() => setResetConfirmUser(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '20px', p: 1 } }}
      >
        <DialogTitle fontWeight={800} sx={{ color: '#f59e0b' }}>
          Reset tiến trình game?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Xóa thú và tiến trình hiện tại của <strong>@{resetConfirmUser?.username}</strong> để bắt đầu lại?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setResetConfirmUser(null)}>Hủy</Button>
          <Button
            variant="contained"
            color="warning"
            disabled={resetGameMutation.isPending}
            onClick={() => {
              if (resetConfirmUser) {
                resetGameMutation.mutate(resetConfirmUser.id);
              }
            }}
          >
            {resetGameMutation.isPending ? 'Đang reset…' : 'Reset game'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: Confirm Delete User */}
      <Dialog open={Boolean(deleteConfirmUser)} onClose={() => setDeleteConfirmUser(null)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={800} sx={{ color: '#ef4444' }}>
          Xóa tài khoản?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Xóa vĩnh viễn tài khoản <strong>@{deleteConfirmUser?.username}</strong> và dữ liệu liên quan.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteConfirmUser(null)}>Hủy</Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (deleteConfirmUser) {
                deleteMutation.mutate(deleteConfirmUser.id);
              }
            }}
          >
            {deleteMutation.isPending ? 'Đang xóa…' : 'Xóa tài khoản'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

export default AiHubUsersPage;
