import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  IconButton,
  SvgIcon,
  Tab,
  Tabs,
  Tooltip,
  Typography,
  type SvgIconProps,
} from '@mui/material';
import {
  AutoAwesome as SparkleIcon,
  Bolt as StaminaIcon,
  CardGiftcard as GiftIcon,
  Diamond as GemIcon,
  Home as HomeIcon,
  Map as MapIcon,
  MenuBook as HandbookIcon,
  Paid as GoldIcon,
  Pets as BeastsIcon,
  Shield as SanctuaryIcon,
  SportsEsports as SlitherIcon,
  Whatshot as PvpIcon,
} from '@mui/icons-material';
import { UserAccountMenu } from '@/components/auth/UserAccountMenu';
import { MAX_STAMINA } from '../../services/beastEconomy';
import type { AnimaArenaTab } from '../../arenaTabs';
import { arenaPalette } from '../../arenaPalette';

function BattleIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props} viewBox="0 -960 960 960">
      <path d="M762-96 645-212l-88 88-28-28q-23-23-23-57t23-57l169-169q23-23 57-23t57 23l28 28-88 88 116 117q12 12 12 28t-12 28l-50 50q-12 12-28 12t-28-12Zm118-628L426-270l5 4q23 23 23 57t-23 57l-28 28-88-88L198-96q-12 12-28 12t-28-12l-50-50q-12-12-12-28t12-28l116-117-88-88 28-28q23-23 57-23t57 23l4 5 454-454h160v160ZM334-583l24-23 23-24-23 24-24 23Zm-56 57L80-724v-160h160l198 198-57 56-174-174h-47v47l174 174-56 57Zm92 199 430-430v-47h-47L323-374l47 47Zm0 0-24-23-23-24 23 24 24 23Z" />
    </SvgIcon>
  );
}

export interface ArenaHudBarProps {
  isSlither: boolean;
  activeTab: AnimaArenaTab;
  resources: { stamina?: number; gold: number; gems: number };
  canClaimCheckIn: boolean;
  onSelectTab: (tab: AnimaArenaTab) => void;
  onGoToBeast: () => void;
  onGoToSlither: () => void;
  onOpenCheckIn: () => void;
  onOpenGuideline: () => void;
}

export function ArenaHudBar({
  isSlither,
  activeTab,
  resources,
  canClaimCheckIn,
  onSelectTab,
  onGoToBeast,
  onGoToSlither,
  onOpenCheckIn,
  onOpenGuideline,
}: ArenaHudBarProps) {
  return (
    <Box
      sx={{
        flexShrink: 0,
        mb: 0,
        px: 0.6,
        py: 0.35,
        borderRadius: 0,
        bgcolor: arenaPalette.hudBg,
        borderBottom: `1px solid ${arenaPalette.hudBorder}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'nowrap',
        gap: { xs: 0.4, sm: 0.8 },
        minHeight: 46,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.2, flexShrink: 0 }}>
        <IconButton
          component={RouterLink}
          to="/"
          size="small"
          aria-label="Về trang chủ"
          sx={{ color: arenaPalette.textMuted }}
        >
          <HomeIcon sx={{ fontSize: 18 }} />
        </IconButton>
        {isSlither && (
          <Tooltip title="Thần thú" arrow>
            <IconButton
              size="small"
              aria-label="Thần thú"
              onClick={onGoToBeast}
              sx={{ color: arenaPalette.accentSky }}
            >
              <BeastsIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {!isSlither && (
        <Tabs
          value={activeTab}
          variant="scrollable"
          scrollButtons={false}
          onChange={(_, val: AnimaArenaTab) => onSelectTab(val)}
          sx={{
            minHeight: 40,
            flex: 1,
            '& .MuiTab-root': {
              minHeight: 40,
              minWidth: { xs: 36, sm: 54 },
              py: 0.4,
              px: { xs: 0.6, sm: 1.2 },
              color: arenaPalette.textDim,
              fontSize: { xs: '0.72rem', sm: '0.8rem' },
              fontWeight: 800,
              textTransform: 'none',
              gap: 0.5,
              borderRadius: '8px',
              transition: 'all 0.15s ease',
              '&:hover': {
                color: arenaPalette.textLight,
                bgcolor: 'rgba(255, 255, 255, 0.05)',
              },
              '& .MuiTab-iconWrapper': { mb: '0 !important', mr: { xs: 0, sm: 0.3 } },
              '& .MuiTab-iconWrapper + *': { display: { xs: 'none', sm: 'inline' } },
            },
            '& .Mui-selected': {
              color: arenaPalette.accentSky,
              '& svg': { filter: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.6))' },
            },
            '& .MuiTabs-indicator': {
              bgcolor: arenaPalette.accentSky,
              height: 2.5,
              borderRadius: '2px',
            },
          }}
        >
          <Tab icon={<MapIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Bản đồ" label="Bản đồ" value="campaign" />
          <Tab icon={<SanctuaryIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Chuồng" label="Chuồng" value="sanctuary" />
          <Tab icon={<BeastsIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Thú" label="Thú" value="beasts" />
          <Tab icon={<SparkleIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Triệu hồi" label="Triệu hồi" value="gacha" />
          <Tab icon={<BattleIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="Đấu" label="Đấu" value="combat" />
          <Tab icon={<PvpIcon sx={{ fontSize: 18 }} />} iconPosition="start" aria-label="PvP" label="PvP" value="pvp" />
        </Tabs>
      )}

      {!isSlither && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.6, sm: 0.9 }, flexShrink: 0 }}>
          <Tooltip title="Thể lực" arrow>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Thể lực ${resources.stamina ?? MAX_STAMINA}`}>
              <StaminaIcon sx={{ fontSize: { xs: 13, sm: 14 }, color: arenaPalette.accentGreen }} />
              <Typography variant="caption" fontWeight={900} sx={{ color: arenaPalette.accentGreen, fontVariantNumeric: 'tabular-nums', fontSize: { xs: '0.72rem', sm: '0.75rem' } }}>
                {resources.stamina ?? MAX_STAMINA}
              </Typography>
            </Box>
          </Tooltip>
          <Tooltip title="Vàng" arrow>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Vàng ${resources.gold}`}>
              <GoldIcon sx={{ fontSize: { xs: 13, sm: 14 }, color: arenaPalette.accentGold }} />
              <Typography variant="caption" fontWeight={900} sx={{ color: arenaPalette.accentGold, fontVariantNumeric: 'tabular-nums', fontSize: { xs: '0.72rem', sm: '0.75rem' } }}>
                {resources.gold >= 10000 ? `${(resources.gold / 1000).toFixed(1)}k` : resources.gold.toLocaleString()}
              </Typography>
            </Box>
          </Tooltip>
          <Tooltip title="Kim cương" arrow>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }} aria-label={`Kim cương ${resources.gems}`}>
              <GemIcon sx={{ fontSize: { xs: 13, sm: 14 }, color: arenaPalette.accentSky }} />
              <Typography variant="caption" fontWeight={900} sx={{ color: arenaPalette.accentSky, fontVariantNumeric: 'tabular-nums', fontSize: { xs: '0.72rem', sm: '0.75rem' } }}>
                {resources.gems.toLocaleString()}
              </Typography>
            </Box>
          </Tooltip>
          <Tooltip title="Điểm danh 7 ngày" arrow>
            <IconButton
              size="small"
              aria-label="Điểm danh 7 ngày"
              data-testid="daily-checkin-button"
              onClick={onOpenCheckIn}
              sx={{
                position: 'relative',
                color: canClaimCheckIn ? arenaPalette.accentAmber : arenaPalette.accentSky,
                bgcolor: canClaimCheckIn ? 'rgba(245, 158, 11, 0.15)' : 'rgba(56, 189, 248, 0.12)',
                border: canClaimCheckIn ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(56, 189, 248, 0.3)',
                p: 0.75,
                '&:hover': { bgcolor: canClaimCheckIn ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.25)' },
              }}
            >
              <GiftIcon sx={{ fontSize: 16 }} />
              {canClaimCheckIn && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    bgcolor: arenaPalette.accentRedSolid,
                    boxShadow: `0 0 6px ${arenaPalette.accentRedSolid}`,
                  }}
                />
              )}
            </IconButton>
          </Tooltip>
          <Tooltip title="Cẩm nang" arrow>
            <IconButton
              size="small"
              aria-label="Cẩm Nang"
              onClick={onOpenGuideline}
              sx={{
                color: arenaPalette.accentSky,
                bgcolor: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                p: 0.75,
                '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.25)' },
              }}
            >
              <HandbookIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Săn mồi" arrow>
            <IconButton
              size="small"
              aria-label="Săn Mồi"
              data-testid="slither-button"
              onClick={onGoToSlither}
              sx={{
                color: arenaPalette.accentSky,
                bgcolor: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                p: 0.75,
                '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.25)' },
              }}
            >
              <SlitherIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <UserAccountMenu />
        </Box>
      )}

      {isSlither && (
        <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <UserAccountMenu />
        </Box>
      )}
    </Box>
  );
}
