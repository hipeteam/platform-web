import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  DeleteOutline as DeleteIcon,
  EditOutlined as EditIcon,
  Pets as PetsIcon,
  RestartAlt as ResetGameIcon,
} from '@mui/icons-material';
import { semantic } from '@/lib/design-tokens';
import type { AdminUserItem } from '../../pages/AiHubUsersPage';

export interface UsersTableProps {
  users: readonly AdminUserItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onEdit: (user: AdminUserItem) => void;
  onResetGame: (user: AdminUserItem) => void;
  onDelete: (user: AdminUserItem) => void;
}

export function UsersTable({
  users,
  loading,
  error,
  onRetry,
  onEdit,
  onResetGame,
  onDelete,
}: UsersTableProps) {
  const theme = useTheme();
  const mode = theme.palette.mode;

  return (
    <TableContainer sx={{ overflowX: 'auto' }}>
      <Table size="small">
        <TableHead sx={{ bgcolor: 'action.hover' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 800 }}>Người dùng</TableCell>
            <TableCell sx={{ fontWeight: 800 }}>Vai trò</TableCell>
            <TableCell sx={{ fontWeight: 800 }}>Game</TableCell>
            <TableCell sx={{ fontWeight: 800 }}>Trạng thái</TableCell>
            <TableCell sx={{ fontWeight: 800 }}>Ngày tạo / đăng nhập</TableCell>
            <TableCell align="right" sx={{ fontWeight: 800 }}>
              Thao tác
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">Đang tải người dùng…</Typography>
              </TableCell>
            </TableRow>
          ) : error ? (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                <Alert
                  severity="error"
                  sx={{ justifyContent: 'center' }}
                  action={
                    <Button size="small" color="inherit" onClick={onRetry}>
                      Thử lại
                    </Button>
                  }
                >
                  Không thể tải danh sách người dùng.
                </Alert>
              </TableCell>
            </TableRow>
          ) : users.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">Không tìm thấy người dùng.</Typography>
              </TableCell>
            </TableRow>
          ) : (
            users.map((user) => {
              const roleLower = user.role.toLowerCase();
              const roleTone =
                roleLower === 'admin' || roleLower === 'owner'
                  ? semantic('error', mode)
                  : roleLower === 'developer'
                    ? semantic('info', mode)
                    : semantic('success', mode);
              const isRootAdmin =
                user.username.toLowerCase() === 'admin' || user.id === '1';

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
                          bgcolor: roleTone.bg,
                          color: roleTone.text,
                          border: `1px solid ${roleTone.border}`,
                        }}
                      >
                        {(user.display_name || user.username).slice(0, 2).toUpperCase()}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={700} noWrap>
                          {user.display_name || user.username}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          noWrap
                        >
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
                        bgcolor: roleTone.bg,
                        color: roleTone.text,
                        border: `1px solid ${roleTone.border}`,
                      }}
                    />
                  </TableCell>

                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <PetsIcon fontSize="small" color="secondary" />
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
                      Tạo:{' '}
                      {user.created_at
                        ? new Date(user.created_at).toLocaleDateString('vi-VN')
                        : '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Đăng nhập:{' '}
                      {user.last_login_at
                        ? new Date(user.last_login_at).toLocaleDateString('vi-VN')
                        : 'Chưa'}
                    </Typography>
                  </TableCell>

                  <TableCell align="right">
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                      <Tooltip title="Sửa tài khoản và vai trò" arrow>
                        <IconButton
                          size="small"
                          aria-label={`Sửa tài khoản ${user.username}`}
                          onClick={() => onEdit(user)}
                          color="primary"
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Reset dữ liệu game về tân thủ" arrow>
                        <IconButton
                          size="small"
                          aria-label={`Reset game cho ${user.username}`}
                          onClick={() => onResetGame(user)}
                          color="warning"
                        >
                          <ResetGameIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      {!isRootAdmin && (
                        <Tooltip title="Xóa tài khoản" arrow>
                          <IconButton
                            size="small"
                            aria-label={`Xóa tài khoản ${user.username}`}
                            onClick={() => onDelete(user)}
                            color="error"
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
  );
}
