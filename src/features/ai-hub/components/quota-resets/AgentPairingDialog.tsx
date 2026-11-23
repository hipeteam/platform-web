import {
  Alert,
  Button,
  DialogContentText,
  Stack,
  TextField,
} from '@mui/material';
import { ContentCopyOutlined } from '@mui/icons-material';
import { ResponsiveDialog } from '@/components/ui';
import { useLanguage } from '@/lib/language-context';
import { getAiHubApiBaseUrl } from '../../api';
import { formatReset } from '../../pages/quota-resets/helpers';
import type { UserQuotaRecord } from '../../types';

export interface AgentPairingDialogProps {
  open: boolean;
  target: UserQuotaRecord | null;
  token: string | null;
  copied: boolean;
  creating: boolean;
  revoking: boolean;
  createError: boolean;
  revokeError: boolean;
  onClose: () => void;
  onCopy: () => void;
  onCreateToken: (quotaId: number) => void;
  onRevokeToken: (quotaId: number) => void;
}

export function AgentPairingDialog({
  open,
  target,
  token,
  copied,
  creating,
  revoking,
  createError,
  revokeError,
  onClose,
  onCopy,
  onCreateToken,
  onRevokeToken,
}: AgentPairingDialogProps) {
  const { lang, t } = useLanguage();
  const isCopilot = target?.platform_key === 'copilot';
  const scriptName = isCopilot ? 'copilot_quota_agent.py' : 'codex_quota_agent.py';
  const runCmd = token
    ? `$env:AI_HUB_API_URL='${getAiHubApiBaseUrl()}'; $env:CODEX_QUOTA_API_URL='${getAiHubApiBaseUrl()}'; python platform-api/scripts/${scriptName} --token '${token}'`
    : '';

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={
        isCopilot
          ? t('Kết nối GitHub Copilot để đồng bộ quota', 'Connect GitHub Copilot quota sync')
          : t('Kết nối Codex để đồng bộ quota', 'Connect Codex quota sync')
      }
      maxWidth="sm"
      actions={
        <>
          <Button onClick={onClose}>{t('Đóng', 'Close')}</Button>
          {target?.agent_paired ? (
            <Button
              color="error"
              disabled={revoking}
              onClick={() => onRevokeToken(target.id)}
            >
              {t('Thu hồi kết nối', 'Revoke connection')}
            </Button>
          ) : (
            <Button
              variant="contained"
              disabled={!target || creating}
              onClick={() => target && onCreateToken(target.id)}
            >
              {creating ? t('Đang tạo…', 'Creating…') : t('Tạo mã ghép nối', 'Generate pairing token')}
            </Button>
          )}
        </>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Alert severity="info" sx={{ fontSize: '0.82rem', borderRadius: 2 }}>
          🛡️{' '}
          {t(
            'Chế độ an toàn (On-demand): Agent chỉ chạy kiểm tra 1 lần duy nhất khi bạn bấm chạy lệnh, không chạy ngầm lặp lại, đảm bảo 100% tuân thủ tiêu chuẩn nhà cung cấp.',
            'Safety mode (On-demand): Agent runs a single check only when you execute the command. It does not run continuous polling, ensuring 100% provider compliance.'
          )}
        </Alert>
        <DialogContentText>
          {isCopilot
            ? t(
                'Đọc quota và ngày reset từ GitHub Copilot API bằng GitHub CLI (`gh auth token`) hoặc Personal Access Token (PAT). Không đọc mã nguồn hay kho lưu trữ.',
                'Reads quota and reset dates via GitHub Copilot API using local `gh` CLI or a PAT. It does not read private source code or repositories.'
              )
            : t(
                'Đọc quota/reset từ app-server của Codex CLI đã đăng nhập trên máy. Không đọc prompt, mã nguồn hay file credential.',
                'Reads quota/reset data from the signed-in Codex app-server. It does not read prompts, source code, or credential files.'
              )}
        </DialogContentText>
        {target?.agent_paired && !token ? (
          <Alert severity="success">
            {target.agent_last_seen_at
              ? t(
                  `Đã ghép nối · đồng bộ gần nhất ${formatReset(target.agent_last_seen_at, lang)}`,
                  `Paired · last sync ${formatReset(target.agent_last_seen_at, lang)}`
                )
              : t(
                  'Đã ghép nối · đang chờ lần đồng bộ đầu tiên.',
                  'Paired · waiting for the first sync.'
                )}
          </Alert>
        ) : null}
        {token ? (
          <>
            <Alert severity="warning">
              {t(
                'Mã chỉ hiển thị lần này. Hãy giữ bí mật; tạo mã mới sẽ thu hồi mã cũ.',
                'This token is shown once. Keep it private; creating another token revokes this one.'
              )}
            </Alert>
            <TextField
              fullWidth
              label={t('Mã ghép nối', 'Pairing token')}
              value={token}
              InputProps={{ readOnly: true }}
            />
            <TextField
              fullWidth
              multiline
              minRows={3}
              label={t(
                'Lệnh PowerShell (chạy tại thư mục dự án)',
                'PowerShell command (run from the project folder)'
              )}
              value={runCmd}
              InputProps={{ readOnly: true }}
            />
            <Button
              startIcon={<ContentCopyOutlined />}
              onClick={async () => {
                await navigator.clipboard.writeText(runCmd);
                onCopy();
              }}
            >
              {copied ? t('Đã sao chép', 'Copied') : t('Sao chép lệnh', 'Copy command')}
            </Button>
          </>
        ) : null}
        {createError ? (
          <Alert severity="error">
            {t('Không thể tạo mã ghép nối.', 'Could not create a pairing token.')}
          </Alert>
        ) : null}
        {revokeError ? (
          <Alert severity="error">
            {t('Không thể thu hồi mã.', 'Could not revoke the token.')}
          </Alert>
        ) : null}
      </Stack>
    </ResponsiveDialog>
  );
}
