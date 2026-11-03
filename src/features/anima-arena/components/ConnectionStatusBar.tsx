import { useState } from "react";
import {
  Box,
  Chip,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
} from "@mui/material";
import {
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
  AccountCircle as AccountCircleIcon,
  Link as LinkIcon,
} from "@mui/icons-material";
import type { ConnectionStatus } from "../types";
import { linkGuestAccount, getGuestProfile } from "../guest-auth";

interface ConnectionStatusBarProps {
  status: ConnectionStatus;
  guestId: string;
  onReconnect: () => void;
}

export function ConnectionStatusBar({ status, guestId, onReconnect }: ConnectionStatusBarProps) {
  const [openLinkModal, setOpenLinkModal] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [linkMsg, setLinkMsg] = useState<{ text: string; error: boolean } | null>(null);

  const profile = getGuestProfile();

  const handleLink = () => {
    const res = linkGuestAccount(emailInput);
    if (res.success) {
      setLinkMsg({ text: res.message, error: false });
      setTimeout(() => {
        setOpenLinkModal(false);
      }, 1500);
    } else {
      setLinkMsg({ text: res.message, error: true });
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "CONNECTED":
        return "success";
      case "CONNECTING":
      case "RECONNECTING":
      case "WAKING_UP":
        return "warning";
      default:
        return "error";
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1.5,
        p: 1.5,
        borderRadius: 2,
        bgcolor: "background.paper",
        border: "1px solid",
        borderColor: "divider",
        mb: 2,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Chip
          icon={status === "CONNECTED" ? <WifiIcon fontSize="small" /> : <WifiOffIcon fontSize="small" />}
          label={`Máy chủ Realtime: ${status}`}
          color={getStatusColor()}
          variant="outlined"
          size="small"
        />

        <Chip
          icon={<AccountCircleIcon fontSize="small" />}
          label={`${profile.displayName} (${guestId.slice(0, 8)})`}
          variant="filled"
          size="small"
        />

        {profile.isLinked ? (
          <Chip
            label={`Đã liên kết: ${profile.linkedEmail}`}
            color="info"
            size="small"
            variant="outlined"
          />
        ) : (
          <Button
            size="small"
            variant="text"
            startIcon={<LinkIcon fontSize="small" />}
            onClick={() => setOpenLinkModal(true)}
            sx={{ textTransform: "none", py: 0 }}
          >
            Liên kết tài khoản
          </Button>
        )}
      </Box>

      {status !== "CONNECTED" && (
        <Button size="small" variant="outlined" onClick={onReconnect} sx={{ textTransform: "none" }}>
          Kết nối lại
        </Button>
      )}

      {/* Account Linking Modal */}
      <Dialog open={openLinkModal} onClose={() => setOpenLinkModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Liên kết tài khoản Tamer</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Liên kết email để bảo vệ tiến trình, Linh thú và điểm Elo của bạn khi đổi trình duyệt hoặc thiết bị.
            Dữ liệu Linh thú hiện tại sẽ được bảo lưu nguyên vẹn.
          </Typography>

          {linkMsg && (
            <Alert severity={linkMsg.error ? "error" : "success"} sx={{ mb: 2 }}>
              {linkMsg.text}
            </Alert>
          )}

          <TextField
            autoFocus
            label="Email của bạn"
            type="email"
            fullWidth
            size="small"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="tamer@example.com"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenLinkModal(false)}>Hủy</Button>
          <Button variant="contained" onClick={handleLink} disabled={!emailInput.trim()}>
            Lưu liên kết
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
