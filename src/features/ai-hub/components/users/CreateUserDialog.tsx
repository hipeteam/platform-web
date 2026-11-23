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

export interface CreateUserFormState {
  username: string;
  email: string;
  display_name: string;
  password: string;
  role: string;
}

export interface RoleOption {
  code: string;
  name: string;
  description: string | null;
}

export interface CreateUserDialogProps {
  open: boolean;
  form: CreateUserFormState;
  roles: readonly RoleOption[];
  saving: boolean;
  onChange: (next: CreateUserFormState) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function CreateUserDialog({
  open,
  form,
  roles,
  saving,
  onChange,
  onClose,
  onSubmit,
}: CreateUserDialogProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title="Tạo người dùng"
      maxWidth="sm"
      disableClose={saving}
      actions={
        <>
          <Button onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button
            variant="contained"
            disabled={saving || !form.username || !form.password}
            onClick={onSubmit}
          >
            {saving ? 'Đang tạo…' : 'Tạo người dùng'}
          </Button>
        </>
      }
    >
      <Stack spacing={2.2} sx={{ mt: 1 }}>
        <TextField
          label="Tên đăng nhập"
          size="small"
          required
          value={form.username}
          onChange={(e) => onChange({ ...form, username: e.target.value })}
          helperText="3-32 ký tự chữ thường, chữ số, gạch dưới"
        />
        <TextField
          label="Tên hiển thị"
          size="small"
          required
          value={form.display_name}
          onChange={(e) => onChange({ ...form, display_name: e.target.value })}
        />
        <TextField
          label="Email"
          type="email"
          size="small"
          required
          value={form.email}
          onChange={(e) => onChange({ ...form, email: e.target.value })}
        />
        <TextField
          label="Mật khẩu khởi tạo"
          type={showPassword ? 'text' : 'password'}
          size="small"
          required
          value={form.password}
          onChange={(e) => onChange({ ...form, password: e.target.value })}
          helperText="Tối thiểu 8 ký tự, có cả chữ và số"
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
        <FormControl size="small">
          <InputLabel>Vai trò</InputLabel>
          <Select
            value={form.role}
            label="Vai trò"
            onChange={(e) => onChange({ ...form, role: e.target.value })}
          >
            {roles.map((r) => (
              <MenuItem key={r.code} value={r.code}>
                {r.name} {r.description ? `(${r.description})` : ''}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>
    </ResponsiveDialog>
  );
}
