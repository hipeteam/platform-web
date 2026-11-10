import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  Grid,
  Chip,
  IconButton,
  Alert,
  Divider,
  Stack,
  Tooltip,
  ButtonGroup,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Clear as ClearIcon,
  Close as CloseIcon,
  ShoppingBag as ShoppingBagIcon,
  Toll as TollIcon,
  CardGiftcard as CardGiftcardIcon,
  FlashOn as FlashOnIcon,
  Shield as ShieldIcon,
  CheckCircle as CheckCircleIcon,
  SportsKabaddi as SportsKabaddiIcon,
} from '@mui/icons-material';

import {
  factionArmoryService,
  ARMORY_CATALOG,
  type ArmoryItem,
  type PlayerArmoryProfile,
  type ArmoryCategory,
} from '../services/factionArmoryService';
import { CharacterLoadoutPreview } from './CharacterLoadoutPreview';

interface FactionArmoryModalProps {
  open: boolean;
  onClose: () => void;
  onProfileChange?: (profile: PlayerArmoryProfile) => void;
}

export const FactionArmoryModal: React.FC<FactionArmoryModalProps> = ({
  open,
  onClose,
  onProfileChange,
}) => {
  const [profile, setProfile] = useState<PlayerArmoryProfile>(() => factionArmoryService.getProfile());
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | 'weapon' | 'accessory' | 'medical' | 'tactical'>('all');
  const [selectedItemId, setSelectedItemId] = useState<string>('weapon_sword');
  const [buyQuantity, setBuyQuantity] = useState<number>(1);

  // Sync profile when modal opens
  useEffect(() => {
    if (open) {
      const current = factionArmoryService.getProfile();
      setProfile(current);
      setFeedback(null);
      setBuyQuantity(1);
    }
  }, [open]);

  const updateProfileState = useCallback(
    (newProfile: PlayerArmoryProfile, msg?: string, isError = false) => {
      setProfile(newProfile);
      if (msg) {
        setFeedback({ type: isError ? 'error' : 'success', message: msg });
      }
      onProfileChange?.(newProfile);
    },
    [onProfileChange]
  );

  const handleBuy = (itemId: string, qty: number) => {
    const res = factionArmoryService.buyItem(itemId, qty);
    updateProfileState(res.nextProfile, res.message, !res.success);
  };

  const handleEquipWeapon = (weaponId: string | null) => {
    const res = factionArmoryService.equipWeapon(weaponId);
    updateProfileState(res.nextProfile, res.message, !res.success);
  };

  const handleEquipAccessory = (accessoryId: string | null) => {
    const res = factionArmoryService.equipAccessory(accessoryId);
    updateProfileState(res.nextProfile, res.message, !res.success);
  };

  const handleEquipSlot = (slotIndex: 0 | 1 | 2, itemId: string | null) => {
    const res = factionArmoryService.equipSlot(slotIndex, itemId);
    updateProfileState(res.nextProfile, res.message, !res.success);
  };

  const handleClaimBonus = () => {
    const res = factionArmoryService.claimBonus();
    updateProfileState(res.nextProfile, res.message, !res.success);
  };

  // Filter catalog items
  const filteredItems = useMemo(() => {
    return ARMORY_CATALOG.filter((item) => {
      if (activeCategory === 'all') return true;
      if (activeCategory === 'weapon') return item.category === 'weapon';
      if (activeCategory === 'accessory') return item.category === 'accessory';
      if (activeCategory === 'medical') {
        return item.category === 'medical' || item.category === 'consumable';
      }
      if (activeCategory === 'tactical') {
        return item.category === 'tactical' || item.category === 'gear';
      }
      return true;
    });
  }, [activeCategory]);

  const selectedItem: ArmoryItem | undefined = useMemo(() => {
    return ARMORY_CATALOG.find((entry) => entry.id === selectedItemId) || ARMORY_CATALOG[0];
  }, [selectedItemId]);

  const equippedWeapon = useMemo(
    () => ARMORY_CATALOG.find((entry) => entry.id === profile.equippedWeapon),
    [profile.equippedWeapon]
  );
  const equippedAccessory = useMemo(
    () => ARMORY_CATALOG.find((entry) => entry.id === profile.equippedAccessory),
    [profile.equippedAccessory]
  );

  const getEquippedSlotItem = (slotIdx: number): ArmoryItem | undefined => {
    const id = profile.equippedSlots[slotIdx as 0 | 1 | 2];
    if (!id) return undefined;
    return ARMORY_CATALOG.find((entry) => entry.id === id);
  };

  const isSelectedWeaponEquipped = profile.equippedWeapon === selectedItem?.id;
  const isSelectedAccessoryEquipped = profile.equippedAccessory === selectedItem?.id;
  const selectedItemOwnedCount = selectedItem ? profile.inventory[selectedItem.id] || 0 : 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: '#0a0f1d',
          color: '#f8fafc',
          borderRadius: 3,
          border: '1px solid rgba(56, 189, 248, 0.2)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85)',
          overflow: 'hidden',
        },
      }}
    >
      {/* Modal Header */}
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          py: 1.5,
          px: 3,
          background: 'linear-gradient(90deg, #0f172a 0%, #1e293b 100%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <ShoppingBagIcon sx={{ color: '#38bdf8', fontSize: 28 }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: '#f8fafc', letterSpacing: 0.5 }}>
              Kho Quân Nhu Chiến Thuật
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8' }}>
              Vũ khí · Phụ kiện nội tại · Trang bị phím tắt trận đấu
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Currency Display */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 2,
              py: 0.75,
              borderRadius: 2,
              backgroundColor: 'rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(234, 179, 8, 0.35)',
            }}
          >
            <TollIcon sx={{ color: '#eab308', fontSize: 22 }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#fde047' }}>
              {profile.gold.toLocaleString('vi-VN')} <span style={{ fontSize: 13, color: '#fef08a' }}>🪙 Vàng</span>
            </Typography>
          </Box>

          {/* Daily Bonus Button */}
          <Button
            variant="contained"
            size="small"
            startIcon={<CardGiftcardIcon />}
            onClick={handleClaimBonus}
            disabled={!factionArmoryService.canClaimDailyBonus(profile)}
            sx={{
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: 2,
              background: 'linear-gradient(90deg, #d97706, #b45309)',
              '&:hover': {
                background: 'linear-gradient(90deg, #b45309, #92400e)',
              },
            }}
          >
            {factionArmoryService.canClaimDailyBonus(profile) ? 'Nhận trợ cấp (+500🪙)' : 'Đã nhận hôm nay'}
          </Button>

          <IconButton onClick={onClose} sx={{ color: '#94a3b8', '&:hover': { color: '#fff' } }}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      {/* Modal Main Content: 3 Columns Split View */}
      <DialogContent sx={{ p: 2.5, backgroundColor: '#0b1120' }}>
        {feedback && (
          <Alert
            severity={feedback.type}
            sx={{
              mb: 2,
              backgroundColor: feedback.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)',
              border: `1px solid ${feedback.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(34, 197, 94, 0.3)'}`,
            }}
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        )}

        <Grid container spacing={2.5}>
          {/* ============================================================== */}
          {/* CỘT 1: PREVIEW NHÂN VẬT & BỘ TRANG BỊ MANG THEO (LOADOUT)      */}
          {/* ============================================================== */}
          <Grid item xs={12} md={3.8}>
            <Stack spacing={2}>
              {/* Character Live Preview Stage */}
              <CharacterLoadoutPreview
                equippedWeaponId={profile.equippedWeapon}
                equippedAccessoryId={profile.equippedAccessory}
                selectedItemId={selectedItem?.id}
              />

              {/* Active Loadout Slots Container */}
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 2,
                  backgroundColor: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: '#38bdf8',
                    letterSpacing: 0.8,
                    display: 'block',
                    mb: 1.5,
                  }}
                >
                  🎮 Bộ Trang Bị Tác Chiến Ra Trận
                </Typography>

                {/* Row 1: Primary Weapon & Passive Accessory */}
                <Grid container spacing={1} sx={{ mb: 1.5 }}>
                  {/* Weapon Slot */}
                  <Grid item xs={6}>
                    <Box
                      sx={{
                        p: 1,
                        borderRadius: 1.5,
                        backgroundColor: equippedWeapon ? 'rgba(30, 41, 59, 0.8)' : 'rgba(15, 23, 42, 0.5)',
                        border: equippedWeapon ? '1px solid rgba(234, 179, 8, 0.5)' : '1px dashed rgba(255, 255, 255, 0.2)',
                        minHeight: 68,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: '#fbbf24', fontWeight: 800, fontSize: '0.68rem' }}>
                          🗡️ VŨ KHÍ
                        </Typography>
                        {equippedWeapon && (
                          <IconButton size="small" onClick={() => handleEquipWeapon(null)} sx={{ p: 0.2, color: '#ef4444' }}>
                            <ClearIcon sx={{ fontSize: 13 }} />
                          </IconButton>
                        )}
                      </Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.8rem' }} noWrap>
                        {equippedWeapon?.nameVi || 'Chưa trang bị'}
                      </Typography>
                    </Box>
                  </Grid>

                  {/* Accessory Slot */}
                  <Grid item xs={6}>
                    <Box
                      sx={{
                        p: 1,
                        borderRadius: 1.5,
                        backgroundColor: equippedAccessory ? 'rgba(30, 41, 59, 0.8)' : 'rgba(15, 23, 42, 0.5)',
                        border: equippedAccessory ? '1px solid rgba(56, 189, 248, 0.5)' : '1px dashed rgba(255, 255, 255, 0.2)',
                        minHeight: 68,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 800, fontSize: '0.68rem' }}>
                          💍 PHỤ KIỆN
                        </Typography>
                        {equippedAccessory && (
                          <IconButton size="small" onClick={() => handleEquipAccessory(null)} sx={{ p: 0.2, color: '#ef4444' }}>
                            <ClearIcon sx={{ fontSize: 13 }} />
                          </IconButton>
                        )}
                      </Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.8rem' }} noWrap>
                        {equippedAccessory?.nameVi || 'Chưa mang'}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>

                {/* Row 2: 3 Hotkey Slots [1], [2], [3] */}
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem', display: 'block', mb: 0.75 }}>
                  Phím tắt kích hoạt nhanh trong trận:
                </Typography>
                <Grid container spacing={1}>
                  {[0, 1, 2].map((slotIdx) => {
                    const item = getEquippedSlotItem(slotIdx);
                    const count = item ? profile.inventory[item.id] || 0 : 0;

                    return (
                      <Grid item xs={4} key={`loadout-slot-${slotIdx}`}>
                        <Box
                          sx={{
                            p: 1,
                            borderRadius: 1.5,
                            backgroundColor: item ? 'rgba(30, 41, 59, 0.8)' : 'rgba(15, 23, 42, 0.4)',
                            border: item ? '1px solid rgba(34, 197, 94, 0.5)' : '1px dashed rgba(255, 255, 255, 0.15)',
                            textAlign: 'center',
                            minHeight: 74,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            position: 'relative',
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Chip
                              label={`[${slotIdx + 1}]`}
                              size="small"
                              sx={{
                                height: 16,
                                fontSize: '0.65rem',
                                fontWeight: 800,
                                backgroundColor: '#1e293b',
                                color: '#38bdf8',
                              }}
                            />
                            {item && (
                              <IconButton
                                size="small"
                                onClick={() => handleEquipSlot(slotIdx as 0 | 1 | 2, null)}
                                sx={{ p: 0.2, color: '#ef4444' }}
                              >
                                <ClearIcon sx={{ fontSize: 12 }} />
                              </IconButton>
                            )}
                          </Box>

                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#f1f5f9', fontSize: '0.72rem' }} noWrap>
                            {item?.nameVi || 'Trống'}
                          </Typography>

                          <Typography variant="caption" sx={{ color: count > 0 ? '#4ade80' : '#ef4444', fontSize: '0.68rem', fontWeight: 700 }}>
                            {item ? `x${count}` : 'Bấm gán'}
                          </Typography>
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            </Stack>
          </Grid>

          {/* ============================================================== */}
          {/* CỘT 2: KHO VẬT PHẨM VÀ CÁC TAB PHÂN LOẠI (INVENTORY GRID)      */}
          {/* ============================================================== */}
          <Grid item xs={12} md={4.4}>
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                backgroundColor: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Category Filter Chips */}
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  color: '#94a3b8',
                  letterSpacing: 0.8,
                  display: 'block',
                  mb: 1.25,
                }}
              >
                📦 Danh Mục Vật Phẩm
              </Typography>

              <Stack direction="row" spacing={0.75} sx={{ mb: 2, flexWrap: 'wrap', gap: 0.5 }}>
                <Chip
                  label="Tất cả"
                  size="small"
                  clickable
                  color={activeCategory === 'all' ? 'primary' : 'default'}
                  onClick={() => setActiveCategory('all')}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label="🗡️ Vũ khí"
                  size="small"
                  clickable
                  color={activeCategory === 'weapon' ? 'primary' : 'default'}
                  onClick={() => setActiveCategory('weapon')}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label="💍 Phụ kiện"
                  size="small"
                  clickable
                  color={activeCategory === 'accessory' ? 'primary' : 'default'}
                  onClick={() => setActiveCategory('accessory')}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label="🧪 Y tế"
                  size="small"
                  clickable
                  color={activeCategory === 'medical' ? 'primary' : 'default'}
                  onClick={() => setActiveCategory('medical')}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label="💣 Chiến thuật"
                  size="small"
                  clickable
                  color={activeCategory === 'tactical' ? 'primary' : 'default'}
                  onClick={() => setActiveCategory('tactical')}
                  sx={{ fontWeight: 700 }}
                />
              </Stack>

              {/* Items Grid */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 1.25,
                  overflowY: 'auto',
                  maxHeight: 460,
                  pr: 0.5,
                }}
              >
                {filteredItems.map((item) => {
                  const isSelected = item.id === selectedItemId;
                  const count = profile.inventory[item.id] || 0;
                  const isEquipped =
                    profile.equippedWeapon === item.id ||
                    profile.equippedAccessory === item.id ||
                    profile.equippedSlots.includes(item.id);

                  return (
                    <Box
                      key={`armory-catalog-${item.id}`}
                      onClick={() => {
                        setSelectedItemId(item.id);
                        setBuyQuantity(1);
                      }}
                      sx={{
                        p: 1.25,
                        borderRadius: 2,
                        cursor: 'pointer',
                        textAlign: 'center',
                        position: 'relative',
                        backgroundColor: isSelected
                          ? 'rgba(56, 189, 248, 0.15)'
                          : isEquipped
                          ? 'rgba(30, 41, 59, 0.7)'
                          : 'rgba(15, 23, 42, 0.45)',
                        border: isSelected
                          ? '2px solid #38bdf8'
                          : isEquipped
                          ? '1px solid rgba(234, 179, 8, 0.4)'
                          : '1px solid rgba(255, 255, 255, 0.08)',
                        transition: 'all 0.18s ease-in-out',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          borderColor: '#38bdf8',
                          boxShadow: '0 6px 16px rgba(0, 0, 0, 0.4)',
                        },
                      }}
                    >
                      {/* Equipped Badge indicator */}
                      {isEquipped && (
                        <Chip
                          label="Đang mang"
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: 4,
                            right: 4,
                            height: 14,
                            fontSize: '0.58rem',
                            fontWeight: 800,
                            backgroundColor: '#0284c7',
                            color: '#fff',
                          }}
                        />
                      )}

                      {/* Item Icon */}
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          mx: 'auto',
                          mb: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          src={item.iconUrl}
                          alt={item.nameVi}
                          style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            imageRendering: 'pixelated',
                            filter: count === 0 ? 'grayscale(0.6)' : 'none',
                          }}
                        />
                      </Box>

                      {/* Item Name */}
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          color: isSelected ? '#38bdf8' : '#f8fafc',
                          mb: 0.5,
                        }}
                        noWrap
                      >
                        {item.nameVi}
                      </Typography>

                      {/* Stock & Cost */}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
                        <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800, fontSize: '0.72rem' }}>
                          {item.costGold} 🪙
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            color: count > 0 ? '#4ade80' : '#94a3b8',
                            fontWeight: 700,
                            fontSize: '0.72rem',
                          }}
                        >
                          {count > 0 ? `x${count}` : 'Chưa có'}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          </Grid>

          {/* ============================================================== */}
          {/* CỘT 3: BẢNG SOI VẬT PHẨM & MUA SẮM / TRANG BỊ (ITEM INSPECTOR)  */}
          {/* ============================================================== */}
          <Grid item xs={12} md={3.8}>
            {selectedItem && (
              <Box
                sx={{
                  p: 2.25,
                  borderRadius: 2,
                  backgroundColor: 'rgba(15, 23, 42, 0.75)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.4)',
                }}
              >
                <Box>
                  {/* Item Large Icon & Title */}
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', mb: 2 }}>
                    <Box
                      sx={{
                        width: 60,
                        height: 60,
                        borderRadius: 2,
                        backgroundColor: 'rgba(30, 41, 59, 0.9)',
                        border: '1px solid rgba(56, 189, 248, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 0 15px rgba(56, 189, 248, 0.2)',
                      }}
                    >
                      <img
                        src={selectedItem.iconUrl}
                        alt={selectedItem.nameVi}
                        style={{ maxWidth: '80%', maxHeight: '80%', imageRendering: 'pixelated' }}
                      />
                    </Box>

                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#f8fafc', lineHeight: 1.2 }}>
                        {selectedItem.nameVi}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 0.5 }}>
                        {selectedItem.nameEn}
                      </Typography>

                      <Chip
                        label={
                          selectedItem.category === 'weapon'
                            ? '🗡️ Vũ Khí Chính'
                            : selectedItem.category === 'accessory'
                            ? '💍 Phụ Kiện Nội Tại'
                            : selectedItem.category === 'medical'
                            ? '🧪 Y Tế Sinh Tồn'
                            : '💣 Chiến Thuật & Đặt Bẫy'
                        }
                        size="small"
                        sx={{
                          height: 18,
                          fontSize: '0.65rem',
                          fontWeight: 800,
                          backgroundColor:
                            selectedItem.category === 'weapon'
                              ? 'rgba(234, 179, 8, 0.15)'
                              : selectedItem.category === 'accessory'
                              ? 'rgba(56, 189, 248, 0.15)'
                              : 'rgba(34, 197, 94, 0.15)',
                          color:
                            selectedItem.category === 'weapon'
                              ? '#fde047'
                              : selectedItem.category === 'accessory'
                              ? '#38bdf8'
                              : '#4ade80',
                        }}
                      />
                    </Box>
                  </Box>

                  {/* Combat Stats Section */}
                  {selectedItem.stats && (
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: 1.5,
                        backgroundColor: 'rgba(30, 41, 59, 0.5)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        mb: 2,
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', display: 'block', mb: 1 }}>
                        Chỉ số chiến đấu
                      </Typography>
                      <Stack spacing={0.6}>
                        {selectedItem.stats.damage && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>Sát thương:</Typography>
                            <Typography variant="caption" sx={{ fontWeight: 800, color: '#ef4444' }}>
                              {selectedItem.stats.damage} DMG
                            </Typography>
                          </Box>
                        )}
                        {selectedItem.stats.speed && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>Tốc độ ra đòn:</Typography>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#f8fafc' }}>
                              {selectedItem.stats.speed}
                            </Typography>
                          </Box>
                        )}
                        {selectedItem.stats.range && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>Tầm tác chiến:</Typography>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#f8fafc' }}>
                              {selectedItem.stats.range}
                            </Typography>
                          </Box>
                        )}
                        {selectedItem.stats.effect && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>Hiệu ứng:</Typography>
                            <Typography variant="caption" sx={{ fontWeight: 800, color: '#38bdf8' }}>
                              {selectedItem.stats.effect}
                            </Typography>
                          </Box>
                        )}
                      </Stack>
                    </Box>
                  )}

                  {/* Description */}
                  <Typography variant="body2" sx={{ color: '#cbd5e1', fontSize: '0.82rem', mb: 2, lineHeight: 1.4 }}>
                    {selectedItem.descriptionVi}
                  </Typography>

                  {/* Stock Info */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="caption" sx={{ color: '#94a3b8' }}>Đang sở hữu trong kho:</Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: selectedItemOwnedCount > 0 ? '#4ade80' : '#ef4444' }}>
                      {selectedItemOwnedCount} cái
                    </Typography>
                  </Box>
                </Box>

                {/* Bottom Actions: Purchase & Equip */}
                <Box>
                  <Divider sx={{ my: 1.5, borderColor: 'rgba(255, 255, 255, 0.08)' }} />

                  {/* Buy Spinner and Purchase Button */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <ButtonGroup size="small" sx={{ border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                      <IconButton
                        size="small"
                        onClick={() => setBuyQuantity((prev) => Math.max(1, prev - 1))}
                        disabled={buyQuantity <= 1}
                        sx={{ color: '#94a3b8' }}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Box sx={{ px: 1.5, display: 'flex', alignItems: 'center', color: '#f8fafc', fontWeight: 800 }}>
                        {buyQuantity}
                      </Box>
                      <IconButton
                        size="small"
                        onClick={() => setBuyQuantity((prev) => Math.min(selectedItem.maxStack, prev + 1))}
                        disabled={selectedItemOwnedCount + buyQuantity >= selectedItem.maxStack}
                        sx={{ color: '#94a3b8' }}
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </ButtonGroup>

                    <Button
                      variant="contained"
                      fullWidth
                      size="small"
                      onClick={() => handleBuy(selectedItem.id, buyQuantity)}
                      disabled={selectedItemOwnedCount >= selectedItem.maxStack}
                      sx={{
                        fontWeight: 800,
                        textTransform: 'none',
                        background: 'linear-gradient(90deg, #d97706, #b45309)',
                        '&:hover': { background: 'linear-gradient(90deg, #b45309, #92400e)' },
                      }}
                    >
                      {selectedItemOwnedCount >= selectedItem.maxStack
                        ? 'Đã đạt tối đa'
                        : `Mua (+${buyQuantity}) · ${(selectedItem.costGold * buyQuantity).toLocaleString('vi-VN')} 🪙`}
                    </Button>
                  </Box>

                  {/* Equip Controls */}
                  {selectedItem.category === 'weapon' && (
                    <Button
                      variant={isSelectedWeaponEquipped ? 'outlined' : 'contained'}
                      color={isSelectedWeaponEquipped ? 'success' : 'primary'}
                      fullWidth
                      disabled={selectedItemOwnedCount <= 0}
                      onClick={() => handleEquipWeapon(isSelectedWeaponEquipped ? null : selectedItem.id)}
                      startIcon={isSelectedWeaponEquipped ? <CheckCircleIcon /> : <FlashOnIcon />}
                      sx={{ fontWeight: 800, textTransform: 'none' }}
                    >
                      {selectedItemOwnedCount <= 0
                        ? 'Chưa sở hữu vũ khí này'
                        : isSelectedWeaponEquipped
                        ? 'Đang trang bị (Bấm để tháo)'
                        : '⚔️ Trang Bị Vào Vũ Khí Chính'}
                    </Button>
                  )}

                  {selectedItem.category === 'accessory' && (
                    <Button
                      variant={isSelectedAccessoryEquipped ? 'outlined' : 'contained'}
                      color={isSelectedAccessoryEquipped ? 'success' : 'info'}
                      fullWidth
                      disabled={selectedItemOwnedCount <= 0}
                      onClick={() => handleEquipAccessory(isSelectedAccessoryEquipped ? null : selectedItem.id)}
                      startIcon={isSelectedAccessoryEquipped ? <CheckCircleIcon /> : <ShieldIcon />}
                      sx={{ fontWeight: 800, textTransform: 'none' }}
                    >
                      {selectedItemOwnedCount <= 0
                        ? 'Chưa sở hữu phụ kiện này'
                        : isSelectedAccessoryEquipped
                        ? 'Đang mang (Bấm để tháo)'
                        : '💍 Đeo Vào Ô Phụ Kiện'}
                    </Button>
                  )}

                  {(selectedItem.category === 'tactical' ||
                    selectedItem.category === 'medical' ||
                    selectedItem.category === 'consumable' ||
                    selectedItem.category === 'gear') && (
                    <Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 0.75, textAlign: 'center' }}>
                        Gán vào ô phím tắt trận đấu:
                      </Typography>
                      <Grid container spacing={1}>
                        {[0, 1, 2].map((slotIdx) => {
                          const isSlotEquipped = profile.equippedSlots[slotIdx as 0 | 1 | 2] === selectedItem.id;
                          return (
                            <Grid item xs={4} key={`equip-action-btn-${slotIdx}`}>
                              <Button
                                variant={isSlotEquipped ? 'contained' : 'outlined'}
                                color={isSlotEquipped ? 'success' : 'primary'}
                                size="small"
                                fullWidth
                                disabled={selectedItemOwnedCount <= 0}
                                onClick={() => handleEquipSlot(slotIdx as 0 | 1 | 2, selectedItem.id)}
                                sx={{ fontWeight: 800, fontSize: '0.72rem', py: 0.6 }}
                              >
                                {isSlotEquipped ? `✓ Ô [${slotIdx + 1}]` : `Gán Ô [${slotIdx + 1}]`}
                              </Button>
                            </Grid>
                          );
                        })}
                      </Grid>
                    </Box>
                  )}
                </Box>
              </Box>
            )}
          </Grid>
        </Grid>
      </DialogContent>

      {/* Modal Footer */}
      <DialogActions
        sx={{
          py: 1.75,
          px: 3,
          background: 'linear-gradient(90deg, #0f172a 0%, #1e293b 100%)',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="caption" sx={{ color: '#94a3b8' }}>
          Mẹo: Chọn vũ khí và phụ kiện phù hợp trước khi vào trận để tối ưu sát thương và khả năng sinh tồn.
        </Typography>

        <Button
          variant="contained"
          color="primary"
          onClick={onClose}
          sx={{
            fontWeight: 800,
            textTransform: 'none',
            px: 3.5,
            py: 1,
            borderRadius: 2,
            background: 'linear-gradient(90deg, #0284c7, #0369a1)',
            boxShadow: '0 4px 15px rgba(2, 132, 199, 0.4)',
            '&:hover': {
              background: 'linear-gradient(90deg, #0369a1, #075985)',
            },
          }}
        >
          Xong & Ra Trận Chiến Đấu ➔
        </Button>
      </DialogActions>
    </Dialog>
  );
};
