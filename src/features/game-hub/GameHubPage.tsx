import { useLocation, Link as RouterLink } from 'react-router-dom';
import {
  ArrowBack as ArrowBackIcon,
  ArrowForward as ArrowForwardIcon,
  ConstructionOutlined as PlannedIcon,
  OpenInNew as OpenInNewIcon,
  SportsEsportsOutlined as GameIcon,
  SportsTennisOutlined as SportsTennisIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Grid,
  Typography,
  useTheme,
} from '@mui/material';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { gameCatalog } from './game-catalog';

export function GameHubPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const location = useLocation();
  const { user } = useAuth();

  const visibleGames = gameCatalog.filter(
    (game) => game.id !== 'happy-club' || user?.role === 'admin'
  );

  // If visiting /games/birdie-bash or /birdie-bash, show dedicated launch view
  const isDedicatedBirdieView =
    location.pathname.startsWith('/games/birdie-bash') ||
    location.pathname === '/birdie-bash';

  if (isDedicatedBirdieView) {
    return (
      <Box sx={{ width: '100%', pt: { xs: 1, md: 1.5 }, pb: { xs: 3, md: 4 } }}>
        <Button
          component={RouterLink}
          to="/games"
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 2, fontWeight: 700, textTransform: 'none' }}
        >
          {isVi ? 'Quay lại Trung tâm trò chơi' : 'Back to Game Hub'}
        </Button>

        <Card
          sx={{
            p: { xs: 3, md: 4 },
            borderRadius: '24px',
            border: `1px solid ${isDark ? 'rgba(56,189,248,0.3)' : 'rgba(3,105,161,0.22)'}`,
            bgcolor: isDark ? 'rgba(17,27,46,0.88)' : 'rgba(255,255,255,0.92)',
            boxShadow: isDark ? '0 16px 40px rgba(0,0,0,0.35)' : '0 12px 30px rgba(15,23,42,0.08)',
            backdropFilter: 'blur(16px)',
            maxWidth: 720,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '16px',
                display: 'grid',
                placeItems: 'center',
                bgcolor: isDark ? 'rgba(56,189,248,0.18)' : 'rgba(37,99,235,0.12)',
                color: isDark ? '#38bdf8' : '#2563eb',
                '& svg': { fontSize: 32 },
              }}
            >
              <SportsTennisIcon />
            </Box>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="h1" sx={{ fontSize: { xs: '1.5rem', sm: '1.8rem' }, fontWeight: 800 }}>
                  Birdie Bash
                </Typography>
                <Chip
                  size="small"
                  label="3D Badminton"
                  color="primary"
                  sx={{ fontWeight: 700, borderRadius: '8px' }}
                />
              </Box>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                Cute 3D badminton game in your browser
              </Typography>
            </Box>
          </Box>

          <Typography
            sx={{
              color: 'text.secondary',
              lineHeight: 1.65,
              mb: 3,
              fontSize: '0.95rem',
            }}
          >
            {isVi
              ? 'Để có góc nhìn 3D toàn cảnh và trải nghiệm mượt mà nhất, trò chơi sẽ được mở trực tiếp trong một tab trình duyệt mới tại birdiebash.pro.vn.'
              : 'For the best full-screen 3D view and smooth gameplay, Birdie Bash opens directly in a new browser tab at birdiebash.pro.vn.'}
          </Typography>

          <Button
            component="a"
            href="https://birdiebash.pro.vn/"
            target="_blank"
            rel="noopener noreferrer"
            variant="contained"
            size="large"
            endIcon={<OpenInNewIcon />}
            sx={{
              minHeight: 48,
              px: 3.5,
              fontSize: '1rem',
              fontWeight: 800,
              borderRadius: '12px',
              boxShadow: '0 6px 20px rgba(37,99,235,0.35)',
            }}
          >
            {isVi ? 'Mở chơi Birdie Bash trong tab mới' : 'Open Birdie Bash in new tab'}
          </Button>
        </Card>
      </Box>
    );
  }

  // DEFAULT VIEW: Compact, streamlined Game Catalog
  return (
    <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: { xs: 3, md: 4 } }}>
      {/* Compact Header - Minimal height so cards are immediately visible */}
      <Box sx={{ mb: { xs: 2, md: 2.5 } }}>
        <Typography
          variant="h1"
          component="h1"
          sx={{
            fontWeight: 800,
            mb: 0.5,
            fontSize: { xs: '1.6rem', sm: '1.9rem', md: '2.1rem' },
            letterSpacing: '-0.02em',
            background: isDark
              ? 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 60%, #94a3b8 100%)'
              : 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #3e5ba3 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {isVi ? 'Trung tâm trò chơi' : 'Game Hub'}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: isDark ? 'rgba(255,255,255,0.7)' : theme.palette.text.secondary,
            lineHeight: 1.5,
          }}
        >
          {isVi
            ? 'Khám phá và khởi chạy trò chơi yêu thích hoặc mở tab mới để chơi toàn màn hình.'
            : 'Launch games directly or open them in external browser tabs for a full-screen experience.'}
        </Typography>
      </Box>

      {/* Grid of Game Cards */}
      <Grid container spacing={2.5}>
        {visibleGames.map((game) => {
          const isAvailable = game.availability === 'available';
          const isPrototype = game.availability === 'prototype';
          const canOpen = isAvailable || isPrototype;
          const isBirdie = game.id === 'birdie-bash';

          const title =
            game.id === 'faction-survival' && isVi
              ? 'Faction Survival Warfare'
              : game.title;

          const subtitle =
            game.id === 'anima-arena' && isVi
              ? 'Đấu trường sinh vật trực tuyến'
              : game.id === 'happy-club' && isVi
                ? 'Mini-game tiệc tùng thời gian thực'
                : game.id === 'birdie-bash' && isVi
                  ? 'Game cầu lông 3D dễ thương trên trình duyệt'
                  : game.id === 'faction-survival' && isVi
                    ? 'Sinh tồn công thành PvPvE'
                    : game.subtitle;

          const description =
            game.id === 'anima-arena' && isVi
              ? 'Khám phá, huấn luyện và chiến đấu cùng các sinh vật trong những chế độ hiện có của Anima Arena.'
              : game.id === 'happy-club' && isVi
                ? 'Tạo hoặc tham gia phòng và chơi Color Rush thời gian thực (server-authoritative) cùng bạn bè.'
                : game.id === 'birdie-bash' && isVi
                  ? 'Trò chơi cầu lông 3D phong cách hoạt hình đáng yêu tại birdiebash.pro.vn. Mở tab mới để chơi toàn màn hình.'
                  : game.id === 'faction-survival' && isVi
                    ? 'Bản thử nghiệm kết nối nhiều người chơi và trạng thái trận từ máy chủ; chưa sẵn sàng phát hành.'
                    : game.description;

          return (
            <Grid item xs={12} sm={6} lg={4} key={game.id}>
              <Card
                component="article"
                sx={{
                  height: '100%',
                  minWidth: 0,
                  borderRadius: '20px',
                  border: `1px solid ${
                    isAvailable
                      ? isDark
                        ? 'rgba(56,189,248,0.28)'
                        : 'rgba(3,105,161,0.22)'
                      : theme.palette.divider
                  }`,
                  bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)',
                  boxShadow: isDark
                    ? '0 12px 30px rgba(0,0,0,0.22)'
                    : '0 12px 30px rgba(15,23,42,0.07)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <CardContent
                  sx={{
                    p: { xs: 2.5, sm: 3 },
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    flexGrow: 1,
                  }}
                >
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 50,
                      height: 50,
                      mb: 2,
                      borderRadius: '14px',
                      display: 'grid',
                      placeItems: 'center',
                      color: canOpen ? 'primary.light' : 'text.secondary',
                      bgcolor: canOpen
                        ? 'rgba(56,189,248,0.14)'
                        : 'rgba(148,163,184,0.12)',
                      '& svg': { fontSize: 26 },
                    }}
                  >
                    {isBirdie ? (
                      <SportsTennisIcon />
                    ) : canOpen ? (
                      <GameIcon />
                    ) : (
                      <PlannedIcon />
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                    <Chip
                      size="small"
                      label={
                        isAvailable
                          ? isVi
                            ? 'Đang chơi'
                            : 'Available'
                          : isPrototype
                            ? isVi
                              ? 'Bản thử nghiệm'
                              : 'Prototype'
                            : isVi
                            ? 'Đang lên kế hoạch'
                            : 'Planned'
                      }
                      color={isAvailable ? 'success' : isPrototype ? 'warning' : 'default'}
                      sx={{
                        fontWeight: 700,
                        ...(isPrototype
                          ? { color: '#111827', '& .MuiChip-label': { color: '#111827' } }
                          : {}),
                      }}
                    />
                    {isBirdie && (
                      <Chip
                        size="small"
                        label={isVi ? 'Tab mới' : 'New Tab'}
                        color="primary"
                        sx={{ fontWeight: 700 }}
                      />
                    )}
                  </Box>

                  <Typography
                    variant="h2"
                    component="h2"
                    sx={{ fontSize: { xs: '1.25rem', sm: '1.35rem' }, mb: 0.5, fontWeight: 700 }}
                  >
                    {title}
                  </Typography>

                  <Typography
                    variant="subtitle2"
                    sx={{
                      color: canOpen ? 'primary.main' : 'text.secondary',
                      fontWeight: 700,
                      mb: 1,
                    }}
                  >
                    {subtitle}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.secondary',
                      lineHeight: 1.6,
                      mb: 2,
                      flexGrow: 1,
                    }}
                  >
                    {description}
                  </Typography>
                </CardContent>

                <CardActions sx={{ p: { xs: 2.5, sm: 3 }, pt: 0 }}>
                  {isBirdie ? (
                    <Button
                      component="a"
                      href="https://birdiebash.pro.vn/"
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="contained"
                      endIcon={<OpenInNewIcon />}
                      fullWidth
                      sx={{ minHeight: 44, fontWeight: 800, borderRadius: '10px' }}
                    >
                      {isVi ? 'Mở tab mới (birdiebash.pro.vn)' : 'Open in new tab'}
                    </Button>
                  ) : canOpen && game.href ? (
                    <Button
                      component={RouterLink}
                      to={game.href}
                      variant={isPrototype ? 'outlined' : 'contained'}
                      endIcon={<ArrowForwardIcon />}
                      fullWidth
                      sx={{ minHeight: 44, fontWeight: 800, borderRadius: '10px' }}
                    >
                      {isPrototype
                        ? isVi ? 'Mở bản thử nghiệm' : 'Open prototype'
                        : isVi ? 'Chơi ngay' : 'Play now'}
                    </Button>
                  ) : (
                    <Button variant="outlined" disabled fullWidth sx={{ minHeight: 44, borderRadius: '10px' }}>
                      {isVi ? 'Chưa thể chơi' : 'Not playable yet'}
                    </Button>
                  )}
                </CardActions>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
