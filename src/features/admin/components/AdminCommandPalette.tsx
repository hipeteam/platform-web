import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Dialog,
  DialogContent,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { SearchOutlined } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '@/lib/language-context'
import { useAiHubAuth } from '@/features/ai-hub/auth-context'
import { ADMIN_NAV_GROUPS, ADMIN_NAV_ITEMS } from '../admin-nav'
import { hasAdminPermission } from '../permissions'

interface AdminCommandPaletteProps {
  open: boolean
  onClose: () => void
}

export function AdminCommandPalette({ open, onClose }: AdminCommandPaletteProps) {
  const navigate = useNavigate()
  const { lang } = useLanguage()
  const { identity } = useAiHubAuth()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  const permittedItems = useMemo(
    () => ADMIN_NAV_ITEMS.filter((item) => hasAdminPermission(identity, item.permission)),
    [identity],
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const navMatches = permittedItems.filter((item) => {
      if (!q) return true
      const label = (lang === 'vi' ? item.labelVi : item.labelEn).toLowerCase()
      return label.includes(q) || item.path.toLowerCase().includes(q)
    })

    const extra: { id: string; title: string; subtitle: string; path: string }[] = []
    if (q.length >= 4 && !q.includes('/')) {
      extra.push({
        id: `jump-run-${q}`,
        title: `Mở lượt chạy "${query.trim()}"`,
        subtitle: `/admin/agentflow/runs/${query.trim()}`,
        path: `/admin/agentflow/runs/${encodeURIComponent(query.trim())}`,
      })
    }

    return [
      ...navMatches.map((item) => {
        const group = ADMIN_NAV_GROUPS.find((g) => g.id === item.group)
        return {
          id: item.id,
          title: lang === 'vi' ? item.labelVi : item.labelEn,
          subtitle: `${group ? (lang === 'vi' ? group.labelVi : group.labelEn) : ''} · ${item.path}`,
          path: item.path,
        }
      }),
      ...extra,
    ]
  }, [permittedItems, query, lang])

  useEffect(() => {
    if (open) {
      setQuery('')
      setSelectedIndex(0)
    }
  }, [open])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const handleSelect = (path: string) => {
    onClose()
    navigate(path)
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth aria-label="Tìm nhanh quản trị">
      <DialogContent sx={{ p: 2 }}>
        <TextField
          autoFocus
          fullWidth
          size="small"
          placeholder="Tìm trang quản trị hoặc nhập Run ID…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setSelectedIndex((i) => Math.min(results.length - 1, i + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setSelectedIndex((i) => Math.max(0, i - 1))
            } else if (e.key === 'Enter' && results[selectedIndex]) {
              e.preventDefault()
              handleSelect(results[selectedIndex].path)
            }
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlined fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />

        <List dense sx={{ mt: 1, maxHeight: 320, overflowY: 'auto' }}>
          {results.length === 0 ? (
            <Box sx={{ py: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Không tìm thấy kết quả phù hợp.
              </Typography>
            </Box>
          ) : (
            results.map((item, idx) => (
              <ListItemButton
                key={item.id}
                selected={idx === selectedIndex}
                onClick={() => handleSelect(item.path)}
                sx={{ borderRadius: 1 }}
              >
                <ListItemText
                  primary={item.title}
                  secondary={item.subtitle}
                  primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
                  secondaryTypographyProps={{ variant: 'caption', sx: { fontFamily: 'monospace' } }}
                />
              </ListItemButton>
            ))
          )}
        </List>

        <Stack direction="row" justifyContent="flex-end" spacing={2} sx={{ pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary">
            ↑↓ di chuyển · Enter mở · Esc đóng
          </Typography>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}
