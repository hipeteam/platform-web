import { useMemo, useState, type ReactNode } from 'react'
import {
  Box,
  Card,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { SearchOutlined } from '@mui/icons-material'
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from './QueryState'

export interface DataTableColumn<T> {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  numeric?: boolean
  width?: number | string
  sortValue?: (row: T) => string | number
  render: (row: T) => ReactNode
  /** Ẩn cột phụ trên card mobile */
  hideOnMobile?: boolean
}

export interface DataTableProps<T> {
  ariaLabel: string
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowId: (row: T) => string
  loading?: boolean
  error?: boolean
  errorMessage?: string
  onRetry?: () => void
  emptyMessage?: string
  emptyActionLabel?: string
  onEmptyAction?: () => void
  onRowClick?: (row: T) => void
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  toolbarExtra?: ReactNode
  defaultSortKey?: string
  defaultSortDir?: 'asc' | 'desc'
  rowsPerPageOptions?: number[]
  defaultRowsPerPage?: number
}

export function DataTable<T>({
  ariaLabel,
  rows,
  columns,
  getRowId,
  loading = false,
  error = false,
  errorMessage,
  onRetry,
  emptyMessage = 'Chưa có dữ liệu.',
  emptyActionLabel,
  onEmptyAction,
  onRowClick,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm…',
  toolbarExtra,
  defaultSortKey,
  defaultSortDir = 'asc',
  rowsPerPageOptions = [10, 25, 50],
  defaultRowsPerPage = 10,
}: DataTableProps<T>) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  const [sortKey, setSortKey] = useState<string | undefined>(defaultSortKey)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(defaultRowsPerPage)

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows
    const col = columns.find((c) => c.key === sortKey)
    if (!col?.sortValue) return rows
    const getVal = col.sortValue
    return [...rows].sort((a, b) => {
      const av = getVal(a)
      const bv = getVal(b)
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [rows, columns, sortKey, sortDir])

  const paginatedRows = useMemo(() => {
    const start = page * rowsPerPage
    return sortedRows.slice(start, start + rowsPerPage)
  }, [sortedRows, page, rowsPerPage])

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPage(0)
  }

  const showToolbar = Boolean(onSearchChange || toolbarExtra)

  return (
    <Stack spacing={1.5}>
      {showToolbar && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.25}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
        >
          {onSearchChange ? (
            <TextField
              size="small"
              value={searchValue ?? ''}
              onChange={(e) => {
                setPage(0)
                onSearchChange(e.target.value)
              }}
              placeholder={searchPlaceholder}
              inputProps={{ 'aria-label': searchPlaceholder }}
              sx={{ minWidth: { sm: 260 }, maxWidth: { sm: 360 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlined fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          ) : (
            <Box />
          )}
          {toolbarExtra && (
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              {toolbarExtra}
            </Stack>
          )}
        </Stack>
      )}

      {loading ? (
        <QueryLoadingState />
      ) : error ? (
        <QueryErrorState message={errorMessage} onRetry={onRetry} />
      ) : rows.length === 0 ? (
        <QueryEmptyState
          message={emptyMessage}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      ) : isMobile ? (
        <Stack spacing={1}>
          {paginatedRows.map((row) => {
            const visibleCols = columns.filter((c) => !c.hideOnMobile)
            const [primaryCol, ...restCols] = visibleCols
            return (
              <Card
                key={getRowId(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                sx={{
                  p: 1.5,
                  borderRadius: 1.5,
                  cursor: onRowClick ? 'pointer' : 'default',
                }}
              >
                {primaryCol && (
                  <Box sx={{ mb: restCols.length > 0 ? 1 : 0 }}>
                    {primaryCol.render(row)}
                  </Box>
                )}
                <Stack spacing={0.5}>
                  {restCols.map((col) => (
                    <Stack
                      key={col.key}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1}
                    >
                      <Typography variant="caption" color="text.secondary">
                        {col.label}
                      </Typography>
                      <Box sx={{ fontVariantNumeric: col.numeric ? 'tabular-nums' : undefined }}>
                        {col.render(row)}
                      </Box>
                    </Stack>
                  ))}
                </Stack>
              </Card>
            )
          })}
          {rows.length > rowsPerPageOptions[0] && (
            <TablePagination
              component="div"
              count={rows.length}
              page={page}
              onPageChange={(_, nextPage) => setPage(nextPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10))
                setPage(0)
              }}
              rowsPerPageOptions={rowsPerPageOptions}
              labelRowsPerPage="Số dòng:"
            />
          )}
        </Stack>
      ) : (
        <Card sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
          <TableContainer>
            <Table size="small" aria-label={ariaLabel}>
              <TableHead>
                <TableRow>
                  {columns.map((col) => (
                    <TableCell
                      key={col.key}
                      align={col.align ?? (col.numeric ? 'right' : 'left')}
                      sx={{ width: col.width, fontWeight: 700, whiteSpace: 'nowrap', py: 1.25 }}
                    >
                      {col.sortValue ? (
                        <TableSortLabel
                          active={sortKey === col.key}
                          direction={sortKey === col.key ? sortDir : 'asc'}
                          onClick={() => handleSort(col.key)}
                        >
                          {col.label}
                        </TableSortLabel>
                      ) : (
                        col.label
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedRows.map((row) => (
                  <TableRow
                    key={getRowId(row)}
                    hover={Boolean(onRowClick)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    sx={{
                      cursor: onRowClick ? 'pointer' : 'default',
                      '& td': { py: 1, height: 42 },
                    }}
                  >
                    {columns.map((col) => (
                      <TableCell
                        key={col.key}
                        align={col.align ?? (col.numeric ? 'right' : 'left')}
                        sx={{
                          fontVariantNumeric: col.numeric ? 'tabular-nums' : undefined,
                        }}
                      >
                        {col.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {rows.length > rowsPerPageOptions[0] && (
            <TablePagination
              component="div"
              count={rows.length}
              page={page}
              onPageChange={(_, nextPage) => setPage(nextPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10))
                setPage(0)
              }}
              rowsPerPageOptions={rowsPerPageOptions}
              labelRowsPerPage="Số dòng:"
            />
          )}
        </Card>
      )}
    </Stack>
  )
}
