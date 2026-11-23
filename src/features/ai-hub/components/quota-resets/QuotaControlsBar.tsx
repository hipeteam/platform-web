import {
  Box,
  Chip,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  GridViewOutlined,
  SearchOutlined,
  SortOutlined,
  TableRowsOutlined,
} from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import type {
  PlatformMeta,
  QuotaSortField,
  QuotaSortOrder,
} from './quotaResetUtils';

export interface QuotaControlsBarProps {
  searchQuery: string;
  platformFilter: string;
  platforms: readonly PlatformMeta[];
  sortField: QuotaSortField;
  sortOrder: QuotaSortOrder;
  viewMode: 'matrix' | 'cards';
  onSearchChange: (value: string) => void;
  onPlatformFilterChange: (platformKey: string) => void;
  onSortChange: (field: QuotaSortField, order: QuotaSortOrder) => void;
  onViewModeChange: (mode: 'matrix' | 'cards') => void;
}

export function QuotaControlsBar({
  searchQuery,
  platformFilter,
  platforms,
  sortField,
  sortOrder,
  viewMode,
  onSearchChange,
  onPlatformFilterChange,
  onSortChange,
  onViewModeChange,
}: QuotaControlsBarProps) {
  const { t } = useLanguage();

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1.5,
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{ flexWrap: 'wrap', flex: 1, minWidth: 0 }}
        useFlexGap
      >
        <TextField
          size="small"
          placeholder={t('Tìm tài khoản, email...', 'Search account, email...')}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          inputProps={{ 'aria-label': t('Tìm tài khoản hoặc email', 'Search account or email') }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlined sx={{ fontSize: 18, color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            width: { xs: '100%', sm: 220 },
            '& .MuiOutlinedInput-root': {
              borderRadius: '10px',
              bgcolor: 'action.hover',
              fontSize: '0.82rem',
            },
          }}
        />
        <Chip
          size="small"
          label={t('Tất cả', 'All')}
          clickable
          color={platformFilter === 'all' ? 'primary' : 'default'}
          onClick={() => onPlatformFilterChange('all')}
          sx={{ fontWeight: platformFilter === 'all' ? 700 : 500 }}
        />
        {platforms.map((p) => (
          <Chip
            key={p.key}
            label={p.name}
            clickable
            color={platformFilter === p.key ? 'primary' : 'default'}
            onClick={() => onPlatformFilterChange(p.key)}
            size="small"
            sx={{ fontWeight: platformFilter === p.key ? 700 : 500 }}
          />
        ))}
      </Stack>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap' }}>
        <TextField
          select
          size="small"
          value={`${sortField}-${sortOrder}`}
          onChange={(e) => {
            const [field, order] = e.target.value.split('-') as [QuotaSortField, QuotaSortOrder];
            onSortChange(field, order);
          }}
          inputProps={{ 'aria-label': t('Sắp xếp danh sách quota', 'Sort quota list') }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SortOutlined sx={{ fontSize: 18, color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            minWidth: { xs: '100%', sm: 195 },
            '& .MuiOutlinedInput-root': {
              borderRadius: '10px',
              bgcolor: 'action.hover',
              fontSize: '0.8rem',
              height: 36,
            },
          }}
        >
          <MenuItem value="account-asc" sx={{ fontSize: '0.82rem' }}>
            {t('Tài khoản: A → Z', 'Account: A → Z')}
          </MenuItem>
          <MenuItem value="account-desc" sx={{ fontSize: '0.82rem' }}>
            {t('Tài khoản: Z → A', 'Account: Z → A')}
          </MenuItem>
          <MenuItem value="plan-asc" sx={{ fontSize: '0.82rem' }}>
            {t('Gói: A → Z', 'Plan: A → Z')}
          </MenuItem>
          <MenuItem value="plan-desc" sx={{ fontSize: '0.82rem' }}>
            {t('Gói: Z → A', 'Plan: Z → A')}
          </MenuItem>
        </TextField>

        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(_, next) => next && onViewModeChange(next)}
          size="small"
        >
          <ToggleButton
            value="matrix"
            sx={{ py: 0.35, px: 1.25, textTransform: 'none', fontSize: '0.8rem', fontWeight: 700 }}
          >
            <TableRowsOutlined sx={{ fontSize: 16, mr: 0.5 }} />
            {t('Bảng ma trận', 'Matrix table')}
          </ToggleButton>
          <ToggleButton
            value="cards"
            sx={{ py: 0.35, px: 1.25, textTransform: 'none', fontSize: '0.8rem', fontWeight: 700 }}
          >
            <GridViewOutlined sx={{ fontSize: 16, mr: 0.5 }} />
            {t('Dạng thẻ', 'Cards')}
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>
    </Box>
  );
}
