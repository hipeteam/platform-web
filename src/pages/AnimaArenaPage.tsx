import { useState } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  Chip,
} from '@mui/material';
import {
  SportsEsports as GameIcon,
  AutoAwesome as SparkleIcon,
  Shield as SanctuaryIcon,
  Diamond as DiamondIcon,
  Paid as GoldIcon,
} from '@mui/icons-material';
import { SlitherArena } from '@/features/anima-arena/components/SlitherArena';
import { BeastArenaGame } from '@/features/anima-arena/components/BeastArenaGame';
import { BeastSanctuary } from '@/features/anima-arena/components/BeastSanctuary';
import { BeastGachaModal } from '@/features/anima-arena/components/BeastGachaModal';
import { beastInventoryService } from '@/features/anima-arena/services/beastInventoryService';
import type { PlayerBeast } from '@/features/anima-arena/types/beast.types';

export function AnimaArenaPage() {
  // Top-level Arena Game Selector: 'slither' vs 'beast'
  const [selectedGame, setSelectedGame] = useState<'slither' | 'beast'>('beast');

  // Beast Arena Subtabs: 'combat' vs 'sanctuary'
  const [beastSubTab, setBeastSubTab] = useState<'combat' | 'sanctuary'>('combat');

  // Inventory, Team & Resources
  const [beasts, setBeasts] = useState<PlayerBeast[]>(() => beastInventoryService.getBeasts());
  const [team, setTeam] = useState<PlayerBeast[]>(() => {
    let t = beastInventoryService.getActiveTeam();
    const all = beastInventoryService.getBeasts();
    if (t.length < 3) {
      for (const b of all) {
        if (!t.some((item) => item.instanceId === b.instanceId)) {
          t.push(b);
          if (t.length >= 3) break;
        }
      }
      beastInventoryService.saveActiveTeam(t.map((b) => b.instanceId));
    }
    return t;
  });
  const [activeBeast, setActiveBeast] = useState<PlayerBeast>(() => team[0] || beasts[0]);
  const [resources, setResources] = useState(() => beastInventoryService.getResources());
  const [isGachaOpen, setIsGachaOpen] = useState(false);

  const refreshData = () => {
    const nextBeasts = beastInventoryService.getBeasts();
    setBeasts(nextBeasts);
    let nextTeam = beastInventoryService.getActiveTeam();
    if (nextTeam.length < 3) {
      for (const b of nextBeasts) {
        if (!nextTeam.some((t) => t.instanceId === b.instanceId)) {
          nextTeam.push(b);
          if (nextTeam.length >= 3) break;
        }
      }
      beastInventoryService.saveActiveTeam(nextTeam.map((b) => b.instanceId));
    }
    setTeam(nextTeam);
    const updatedActive = nextBeasts.find((b) => b.instanceId === activeBeast.instanceId) || nextTeam[0] || nextBeasts[0];
    setActiveBeast(updatedActive);
    setResources(beastInventoryService.getResources());
  };

  const handleUpdateTeam = (teamIds: string[]) => {
    const nextBeasts = beastInventoryService.getBeasts();
    let newTeam = nextBeasts.filter((b) => teamIds.includes(b.instanceId));
    if (newTeam.length < 3) {
      for (const b of nextBeasts) {
        if (!newTeam.some((t) => t.instanceId === b.instanceId)) {
          newTeam.push(b);
          if (newTeam.length >= 3) break;
        }
      }
    }
    beastInventoryService.saveActiveTeam(newTeam.map((b) => b.instanceId));
    setTeam(newTeam);
    if (!teamIds.includes(activeBeast.instanceId) && newTeam.length > 0) {
      setActiveBeast(newTeam[0]);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        pt: { xs: 0.5, md: 1 },
        pb: { xs: 2, md: 3 },
      }}
    >
      {/* Page Header with Game Switcher & Resource Badges */}
      <Box
        sx={{
          mb: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
          p: 1.8,
          borderRadius: 3,
          bgcolor: 'rgba(15, 23, 42, 0.8)',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography
              variant="h5"
              fontWeight={900}
              sx={{
                letterSpacing: '-0.02em',
                background: 'linear-gradient(135deg, #f8fafc 0%, #38bdf8 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {selectedGame === 'beast' ? '🐉 Đấu Trường Thần Thú (Beast Arena 3v3)' : '🐍 Đấu Trường Rắn Săn Mồi (Slither Arena)'}
            </Typography>
            <Chip
              label="ONLINE PVP"
              size="small"
              sx={{ bgcolor: 'rgba(34, 197, 94, 0.2)', color: '#4ade80', fontWeight: 900, fontSize: '0.65rem' }}
            />
          </Box>
          <Typography variant="body2" sx={{ color: '#94a3b8', mt: 0.2, fontSize: '0.82rem' }}>
            {selectedGame === 'beast'
              ? 'Chiến Đấu 3v3 Đổi Thú • Nội Tại Tộc Hệ • Chuồng Môi Trường Thu Hoạch AFK • Gacha & Cửa Hàng Tinh Hồn'
              : 'Thu thập năng lượng • Bứt tốc chặn đầu • Tranh tài giật Top 1 Bảng Xếp Hạng thời gian thực'}
          </Typography>
        </Box>

        {/* Resources & Switcher */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          {selectedGame === 'beast' && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, bgcolor: 'rgba(255,255,255,0.06)', px: 1.2, py: 0.4, borderRadius: 2 }}>
                <DiamondIcon sx={{ color: '#38bdf8', fontSize: 18 }} />
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#38bdf8' }}>
                  {resources.gems}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, bgcolor: 'rgba(255,255,255,0.06)', px: 1.2, py: 0.4, borderRadius: 2 }}>
                <GoldIcon sx={{ color: '#eab308', fontSize: 18 }} />
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#eab308' }}>
                  {resources.gold}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, bgcolor: 'rgba(255,255,255,0.06)', px: 1.2, py: 0.4, borderRadius: 2 }}>
                <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 900 }}>
                  {resources.shards} 💎 Mảnh
                </Typography>
              </Box>
            </Box>
          )}

          {/* Top Switcher Button between the 2 Games */}
          <Box sx={{ display: 'flex', bgcolor: 'rgba(255,255,255,0.06)', p: 0.4, borderRadius: 2 }}>
            <Button
              size="small"
              onClick={() => setSelectedGame('beast')}
              sx={{
                bgcolor: selectedGame === 'beast' ? '#38bdf8' : 'transparent',
                color: selectedGame === 'beast' ? '#000' : '#cbd5e1',
                fontWeight: 900,
                borderRadius: 1.5,
                px: 1.8,
                '&:hover': { bgcolor: selectedGame === 'beast' ? '#38bdf8' : 'rgba(255,255,255,0.08)' },
              }}
            >
              🐉 Đấu Trường Thú
            </Button>
            <Button
              size="small"
              onClick={() => setSelectedGame('slither')}
              sx={{
                bgcolor: selectedGame === 'slither' ? '#22c55e' : 'transparent',
                color: selectedGame === 'slither' ? '#000' : '#cbd5e1',
                fontWeight: 900,
                borderRadius: 1.5,
                px: 1.8,
                '&:hover': { bgcolor: selectedGame === 'slither' ? '#22c55e' : 'rgba(255,255,255,0.08)' },
              }}
            >
              🐍 Rắn Săn Mồi
            </Button>
          </Box>
        </Box>
      </Box>

      {/* RENDER BEAST ARENA GAME */}
      {selectedGame === 'beast' && (
        <Box>
          {/* Sub Navigation: Battle vs Sanctuary vs Gacha */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <Tabs
              value={beastSubTab}
              onChange={(_, val) => setBeastSubTab(val)}
              sx={{
                '& .MuiTab-root': { color: '#94a3b8', fontWeight: 800, minHeight: 44 },
                '& .Mui-selected': { color: '#38bdf8' },
                '& .MuiTabs-indicator': { bgcolor: '#38bdf8' },
              }}
            >
              <Tab icon={<GameIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Chiến Đấu 3v3 (PvE / PvP)" value="combat" />
              <Tab icon={<SanctuaryIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Chuồng Sinh Thái & Nuôi Thú" value="sanctuary" />
            </Tabs>

            <Button
              variant="contained"
              startIcon={<SparkleIcon />}
              onClick={() => setIsGachaOpen(true)}
              sx={{
                background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
                color: '#000',
                fontWeight: 900,
                borderRadius: 2,
                boxShadow: '0 0 16px rgba(234, 179, 8, 0.4)',
              }}
            >
              GACHA & ĐỔI MẢNH
            </Button>
          </Box>

          {/* Subtab 1: Combat Mode */}
          {beastSubTab === 'combat' && (
            <BeastArenaGame
              playerBeast={activeBeast}
              team={team}
              onSwitchActiveBeast={setActiveBeast}
              resources={resources}
              onResourcesUpdated={refreshData}
              onOpenGacha={() => setIsGachaOpen(true)}
            />
          )}

          {/* Subtab 2: Sanctuary, Habitat AFK & Evolution */}
          {beastSubTab === 'sanctuary' && (
            <BeastSanctuary
              beasts={beasts}
              activeBeast={activeBeast}
              onSelectActiveBeast={setActiveBeast}
              team={team}
              onUpdateTeam={handleUpdateTeam}
              resources={resources}
              onRefreshData={refreshData}
            />
          )}

          {/* Gacha & Shard Shop Modal */}
          <BeastGachaModal
            open={isGachaOpen}
            onClose={() => setIsGachaOpen(false)}
            resources={resources}
            onResourcesUpdated={refreshData}
          />
        </Box>
      )}

      {/* RENDER SLITHER ARENA GAME */}
      {selectedGame === 'slither' && <SlitherArena />}
    </Box>
  );
}

export default AnimaArenaPage;
