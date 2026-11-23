import { useState } from 'react';
import {
  Button,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { ResponsiveDialog } from '@/components/ui';
import type { RoleOption } from './CreateUserDialog';

export interface EditUserFormState {
  display_name: string;
  email: string;
  role: string;
  is_active: boolean;
  password: string;
}

export interface EditUserDialogProps {
  open: boolean;
  username?: string;
  form: EditUserFormState;
  roles: readonly RoleOption[];
  saving: boolean;
  onChange: (next: EditUserFormState) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function EditUserDialog({
  open,
  username,
  form,
  roles,
  saving,
  onChange,
  onClose,
  onSubmit,
}: EditUserDialogProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={`Sửa người dùng · @${username ?? ''}`}
      maxWidth="sm"
      disableClose={saving}
      actions={
        <>
          <Button onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button variant="contained" disabled={saving} onClick={onSubmit}>
            {saving ? 'Đang lưu…' : 'Lưu'}
          </Button>
        </>
      }
    >
      <Stack spacing={2.2} sx={{ mt: 1 }}>
        <TextField
          label="Tên hiển thị"
          size="small"
          value={form.display_name}
          onChange={(e) => onChange({ ...form, display_name: e.target.value })}
        />
        <TextField
          label="Email"
          type="email"
          size="small"
          value={form.email}
          onChange={(e) => onChange({ ...form, email: e.target.value })}
        />
        <FormControl size="small">
          <InputLabel>Vai trò</InputLabel>
          <Select
            value={form.role}
            label="Vai trò"
            onChange={(e) => onChange({ ...form, role: e.target.value })}
          >
            {roles.map((r) => (
              <MenuItem key={r.code} value={r.code}>
                {r.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small">
          <InputLabel>Trạng thái</InputLabel>
          <Select
            value={form.is_active ? 'active' : 'disabled'}
            label="Trạng thái"
            onChange={(e) =>
              onChange({ ...form, is_active: e.target.value === 'active' })
            }
          >
            <MenuItem value="active">Hoạt động (Active)</MenuItem>
            <MenuItem value="disabled">Khóa tài khoản (Disabled)</MenuItem>
          </Select>
        </FormControl>
        <TextField
          label="Mật khẩu mới (không bắt buộc)"
          type={showPassword ? 'text' : 'password'}
          size="small"
          value={form.password}
          onChange={(e) => onChange({ ...form, password: e.target.value })}
          helperText="Để trống nếu giữ mật khẩu hiện tại"
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  edge="end"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Stack>
    </ResponsiveDialog>
  );
}
