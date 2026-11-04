import { Box, Typography } from "@mui/material";
import { SlitherArena } from "@/features/anima-arena/components/SlitherArena";

export function AnimaArenaPage() {
  return (
    <Box
      sx={{
        width: "100%",
        pt: { xs: 0.5, md: 1 },
        pb: { xs: 2, md: 3 },
      }}
    >
      {/* Page Title & Subtitle */}
      <Box sx={{ mb: 1.8, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 1 }}>
        <Box>
          <Typography
            variant="h5"
            fontWeight={900}
            sx={{
              letterSpacing: "-0.02em",
              background: "linear-gradient(135deg, #f8fafc 0%, #38bdf8 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            🐍 Đấu Trường Rắn Săn Mồi (Slither Arena Online)
          </Typography>
          <Typography variant="body2" sx={{ color: "#94a3b8", mt: 0.2, fontSize: "0.82rem" }}>
            Đấu trường nhiều người chơi thời gian thực • Thu thập năng lượng • Bứt tốc chặn đầu • Tranh tài giật Top 1 Bảng Xếp Hạng
          </Typography>
        </Box>
      </Box>

      {/* Main Game Screen */}
      <SlitherArena />
    </Box>
  );
}

export default AnimaArenaPage;
