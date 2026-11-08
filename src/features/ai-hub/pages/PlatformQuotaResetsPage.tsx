import { useMemo, useState } from 'react'
import { Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { AddOutlined, EditOutlined, ScheduleOutlined } from '@mui/icons-material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/language-context'
import { usePlatformQuotaResets, savePlatformQuotaReset } from '../api'

const knownPlatforms = [
  { key: 'codex', name: 'OpenAI Codex', mark: '✳', color: '#68d391' },
  { key: 'antigravity', name: 'Google Antigravity', mark: '✦', color: '#8ab4f8' },
  { key: 'cursor', name: 'Cursor', mark: '⌘', color: '#c4b5fd' },
]
type Draft = { platform_key: string; platform_name: string; reset_at: string; timezone: string; note: string }

function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function formatReset(iso: string | null, locale: string) {
  if (!iso) return locale === 'vi' ? 'Chưa nhập thời gian' : 'No reset time entered'
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

export function PlatformQuotaResetsPage() {
  const { lang } = useLanguage()
  const queryClient = useQueryClient()
  const query = usePlatformQuotaResets()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const mutation = useMutation({
    mutationFn: savePlatformQuotaReset,
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['ai-hub', 'platform-quota-resets'] }); setDialogOpen(false) },
  })
  const saved = useMemo(() => new Map((query.data ?? []).map((item) => [item.platform_key, item])), [query.data])
  const platforms = [...knownPlatforms, ...(query.data ?? []).filter((item) => !knownPlatforms.some((known) => known.key === item.platform_key)).map((item) => ({ key: item.platform_key, name: item.platform_name, mark: 'AI', color: '#94a3b8' }))]
  const t = (vi: string, en: string) => lang === 'vi' ? vi : en
  const openEditor = (platform?: typeof platforms[number]) => {
    const existing = platform ? saved.get(platform.key) : undefined
    setDraft({ platform_key: platform?.key ?? '', platform_name: existing?.platform_name ?? platform?.name ?? '', reset_at: toLocalInput(existing?.reset_at ?? null), timezone: existing?.timezone ?? 'Asia/Ho_Chi_Minh', note: existing?.note ?? '' })
    setDialogOpen(true)
  }
  const update = (field: keyof Draft) => (event: React.ChangeEvent<HTMLInputElement>) => setDraft((current) => current ? { ...current, [field]: event.target.value } : current)

  if (query.isLoading) return <Stack alignItems="center" sx={{ py: 4 }}><Typography>Loading…</Typography></Stack>
  if (query.isError) return <Alert severity="error">{t('Không thể tải lịch reset quota.', 'Unable to load quota reset schedules.')}</Alert>

  return <Stack spacing={3}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 2, flexWrap: 'wrap' }}>
      <Box><Typography variant="h4" fontWeight={750}>{t('Lịch reset quota', 'Quota reset schedule')}</Typography><Typography color="text.secondary" sx={{ mt: 0.5 }}>{t('Theo dõi thời điểm quota của các AI agent được làm mới.', 'Track when AI agent quotas refresh.')}</Typography></Box>
      <Button variant="contained" startIcon={<AddOutlined />} onClick={() => openEditor()}>{t('Thêm nền tảng', 'Add platform')}</Button>
    </Box>
    <Alert severity="info">{t('Thời gian được quản trị viên nhập thủ công. Tự động kiểm tra sẽ được bổ sung sau.', 'Times are entered manually. Automatic checking can be added later.')}</Alert>
    <Grid container spacing={2}>{platforms.map((platform) => {
      const item = saved.get(platform.key)
      return <Grid item xs={12} md={6} lg={4} key={platform.key}><Card variant="outlined" sx={{ height: '100%', borderRadius: 3, backgroundImage: 'none' }}><CardContent sx={{ p: 2.5 }}><Stack spacing={2.5}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}><Box aria-hidden sx={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 2.5, bgcolor: `${platform.color}18`, color: platform.color, fontSize: 23, fontWeight: 700 }}>{platform.mark}</Box><Box sx={{ flex: 1, minWidth: 0 }}><Typography fontWeight={700}>{item?.platform_name ?? platform.name}</Typography><Typography variant="caption" color="text.secondary">{platform.key}</Typography></Box><Chip size="small" label={item?.source === 'AUTOMATIC' ? t('Tự động', 'Automatic') : t('Thủ công', 'Manual')} variant="outlined" /></Box>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}><ScheduleOutlined color="action" fontSize="small" /><Box><Typography variant="body2" fontWeight={650}>{formatReset(item?.reset_at ?? null, lang)}</Typography><Typography variant="caption" color="text.secondary">{item?.timezone ?? 'Asia/Ho_Chi_Minh'}</Typography></Box></Box>
        {item?.note ? <Typography variant="body2" color="text.secondary">{item.note}</Typography> : null}<Button startIcon={<EditOutlined />} variant="outlined" onClick={() => openEditor(platform)}>{t('Cập nhật thời gian', 'Update reset time')}</Button>
      </Stack></CardContent></Card></Grid>
    })}</Grid>
    <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm"><DialogTitle>{t('Cập nhật lịch quota', 'Update quota schedule')}</DialogTitle>{draft ? <><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
      <TextField select label={t('Nền tảng', 'Platform')} value={draft.platform_key} onChange={(event) => { const platform = platforms.find((entry) => entry.key === event.target.value); setDraft({ ...draft, platform_key: event.target.value, platform_name: platform?.name ?? draft.platform_name }) }} disabled={Boolean(saved.get(draft.platform_key))}>{platforms.map((platform) => <MenuItem key={platform.key} value={platform.key}>{platform.name}</MenuItem>)}<MenuItem value="custom">{t('Khác', 'Other')}</MenuItem></TextField>
      {(draft.platform_key === 'custom' || (!knownPlatforms.some((item) => item.key === draft.platform_key) && !saved.has(draft.platform_key))) ? <TextField label={t('Tên nền tảng', 'Platform name')} value={draft.platform_name} onChange={update('platform_name')} required /> : null}
      <TextField label={t('Thời điểm reset', 'Reset time')} type="datetime-local" value={draft.reset_at} onChange={update('reset_at')} InputLabelProps={{ shrink: true }} />
      <TextField select label={t('Múi giờ', 'Timezone')} value={draft.timezone} onChange={update('timezone')}><MenuItem value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (UTC+7)</MenuItem><MenuItem value="UTC">UTC</MenuItem><MenuItem value="America/Los_Angeles">America/Los_Angeles</MenuItem></TextField>
      <TextField label={t('Ghi chú', 'Note')} value={draft.note} onChange={update('note')} multiline minRows={2} inputProps={{ maxLength: 1000 }} />{mutation.isError ? <Alert severity="error">{t('Lưu không thành công. Vui lòng thử lại.', 'Could not save changes. Please try again.')}</Alert> : null}
    </Stack></DialogContent><DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setDialogOpen(false)}>{t('Hủy', 'Cancel')}</Button><Button variant="contained" disabled={!draft.platform_key || !draft.platform_name.trim() || mutation.isPending} onClick={() => mutation.mutate({ ...draft, reset_at: draft.reset_at ? new Date(draft.reset_at).toISOString() : null })}>{t('Lưu', 'Save')}</Button></DialogActions></> : null}</Dialog>
  </Stack>
}
