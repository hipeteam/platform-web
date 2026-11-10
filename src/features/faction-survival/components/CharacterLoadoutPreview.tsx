import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Box,
  Typography,
  Button,
  ButtonGroup,
  Chip,
  Stack,
  Tooltip,
} from '@mui/material';
import {
  FlashOn as FlashOnIcon,
  Shield as ShieldIcon,
  SportsKabaddi as SportsKabaddiIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';

import {
  tankSpriteSheets,
  rangerSpriteSheets,
  warriorSpriteSheets,
  pixelFxEffects,
} from '../../faction-survival-art-prototype/art-prototype-assets';
import { ARMORY_CATALOG, type ArmoryItem } from '../services/factionArmoryService';

export type PreviewHeroClass = 'knight' | 'ranger' | 'warrior';

interface CharacterLoadoutPreviewProps {
  equippedWeaponId: string | null;
  equippedAccessoryId: string | null;
  selectedItemId?: string | null;
}

export const CharacterLoadoutPreview: React.FC<CharacterLoadoutPreviewProps> = ({
  equippedWeaponId,
  equippedAccessoryId,
  selectedItemId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Class selection state
  const [heroClass, setHeroClass] = useState<PreviewHeroClass>('knight');
  const [isAttacking, setIsAttacking] = useState(false);

  // If user selected a specific weapon in inspector, preview it or use equipped weapon
  const activeWeaponId = useMemo(() => {
    if (selectedItemId) {
      const selected = ARMORY_CATALOG.find((entry) => entry.id === selectedItemId);
      if (selected && selected.category === 'weapon') return selected.id;
    }
    return equippedWeaponId || 'weapon_sword';
  }, [selectedItemId, equippedWeaponId]);

  const activeAccessoryId = useMemo(() => {
    if (selectedItemId) {
      const selected = ARMORY_CATALOG.find((entry) => entry.id === selectedItemId);
      if (selected && selected.category === 'accessory') return selected.id;
    }
    return equippedAccessoryId;
  }, [selectedItemId, equippedAccessoryId]);

  const weaponItem = useMemo(
    () => ARMORY_CATALOG.find((item) => item.id === activeWeaponId),
    [activeWeaponId]
  );
  const accessoryItem = useMemo(
    () => ARMORY_CATALOG.find((item) => item.id === activeAccessoryId),
    [activeAccessoryId]
  );

  // Automatically adapt class to weapon when weapon changes
  useEffect(() => {
    if (activeWeaponId === 'weapon_crossbow') {
      setHeroClass('ranger');
    } else if (activeWeaponId === 'weapon_axe') {
      setHeroClass('knight');
    }
  }, [activeWeaponId]);

  // Handle Attack button trigger
  const handleTriggerAttack = () => {
    setIsAttacking(true);
    window.setTimeout(() => {
      setIsAttacking(false);
    }, 900);
  };

  // Canvas Animation Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isMounted = true;
    let animationFrameId: number;
    let frameIndex = 0;
    let tickCount = 0;
    let auraAngle = 0;

    // Load sprite sheets
    const knightImg = new Image();
    knightImg.src = isAttacking ? tankSpriteSheets.attack.url : tankSpriteSheets.run.url;

    const rangerImg = new Image();
    rangerImg.src = isAttacking ? rangerSpriteSheets.attack.url : rangerSpriteSheets.idle.url;

    const warriorImg = new Image();
    warriorImg.src = isAttacking ? warriorSpriteSheets.attack.url : warriorSpriteSheets.idle.url;

    const slashImg = new Image();
    slashImg.src = pixelFxEffects['sword-slash'].url;

    const render = () => {
      if (!isMounted) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // 1. Draw glowing stone pedestal
      const centerX = width / 2;
      const pedestalY = height - 46;

      // Pedestal ambient shadow
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(centerX, pedestalY + 12, 60, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      // Pedestal stone rim
      const pedGrad = ctx.createLinearGradient(centerX - 50, pedestalY, centerX + 50, pedestalY + 20);
      pedGrad.addColorStop(0, '#1e293b');
      pedGrad.addColorStop(0.5, '#334155');
      pedGrad.addColorStop(1, '#0f172a');
      ctx.beginPath();
      ctx.ellipse(centerX, pedestalY, 54, 18, 0, 0, Math.PI * 2);
      ctx.fillStyle = pedGrad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      // Pedestal rune glow inner ring
      ctx.beginPath();
      ctx.ellipse(centerX, pedestalY, 40, 12, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2. Render Passive Accessory Aura (Under/Around character)
      auraAngle += 0.04;
      if (activeAccessoryId === 'acc_boots') {
        // Cyan wind swiftness trails
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#0284c7';
        ctx.shadowBlur = 10;
        for (let i = 0; i < 3; i++) {
          const a = auraAngle + (i * (Math.PI * 2 / 3));
          const ox = centerX + Math.cos(a) * 36;
          const oy = pedestalY - 10 + Math.sin(a) * 10;
          ctx.beginPath();
          ctx.arc(ox, oy, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#7dd3fc';
          ctx.fill();
        }
        ctx.restore();
      } else if (activeAccessoryId === 'acc_spikes') {
        // Shield defense ring
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(centerX, pedestalY - 45, 45, 52, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.6)';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#eab308';
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();
      } else if (activeAccessoryId === 'acc_vampiric') {
        // Crimson soul motes rising
        ctx.save();
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#dc2626';
        ctx.shadowBlur = 8;
        for (let i = 0; i < 4; i++) {
          const px = centerX - 24 + ((i * 18 + auraAngle * 15) % 48);
          const py = pedestalY - 20 - ((auraAngle * 25 + i * 20) % 70);
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (activeAccessoryId === 'acc_mask') {
        // Emerald bio-shield ring
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(centerX, pedestalY - 45, 42, 48, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.7)';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Render Hero Character Sprite
      tickCount++;
      const frameDelay = 6;
      if (tickCount % frameDelay === 0) {
        frameIndex++;
      }

      ctx.imageSmoothingEnabled = false;

      if (heroClass === 'knight') {
        const spriteConfig = isAttacking ? tankSpriteSheets.attack : tankSpriteSheets.run;
        const totalFrames = spriteConfig.frameCount;
        const frameW = spriteConfig.frameWidth;
        const frameH = spriteConfig.frameHeight;
        const currentFrame = frameIndex % totalFrames;

        const drawScale = 3.6;
        const drawW = frameW * drawScale;
        const drawH = frameH * drawScale;
        const destX = centerX - drawW / 2;
        const destY = pedestalY - drawH + 18;

        if (knightImg.complete && knightImg.naturalWidth > 0) {
          ctx.drawImage(
            knightImg,
            currentFrame * frameW,
            0,
            frameW,
            frameH,
            destX,
            destY,
            drawW,
            drawH
          );
        }

        // Slashing arc when attacking
        if (isAttacking && slashImg.complete && slashImg.naturalWidth > 0) {
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.drawImage(slashImg, 0, 0, 48, 48, centerX + 10, pedestalY - 70, 70, 70);
          ctx.restore();
        }
      } else if (heroClass === 'ranger') {
        const spriteConfig = isAttacking ? rangerSpriteSheets.attack : rangerSpriteSheets.idle;
        const totalFrames = spriteConfig.frameCount;
        const frameW = spriteConfig.frameWidth;
        const frameH = spriteConfig.frameHeight;
        const currentFrame = frameIndex % totalFrames;

        const drawScale = 3.6;
        const drawW = frameW * drawScale;
        const drawH = frameH * drawScale;
        const destX = centerX - drawW / 2;
        const destY = pedestalY - drawH + 18;

        if (rangerImg.complete && rangerImg.naturalWidth > 0) {
          ctx.drawImage(
            rangerImg,
            currentFrame * frameW,
            0,
            frameW,
            frameH,
            destX,
            destY,
            drawW,
            drawH
          );
        }

        // Crossbow arrow laser line when attacking
        if (isAttacking) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(centerX + 20, pedestalY - 45);
          ctx.lineTo(centerX + 85, pedestalY - 45);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // warrior
        const spriteConfig = isAttacking ? warriorSpriteSheets.attack : warriorSpriteSheets.idle;
        const totalFrames = spriteConfig.frameCount;
        const frameW = spriteConfig.frameWidth;
        const frameH = spriteConfig.frameHeight;
        const currentFrame = frameIndex % totalFrames;

        const drawScale = 0.8;
        const drawW = frameW * drawScale;
        const drawH = frameH * drawScale;
        const destX = centerX - drawW / 2;
        const destY = pedestalY - drawH + 35;

        if (warriorImg.complete && warriorImg.naturalWidth > 0) {
          ctx.drawImage(
            warriorImg,
            currentFrame * frameW,
            0,
            frameW,
            frameH,
            destX,
            destY,
            drawW,
            drawH
          );
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      isMounted = false;
      cancelAnimationFrame(animationFrameId);
    };
  }, [heroClass, isAttacking, activeAccessoryId]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.85) 0%, rgba(30, 41, 59, 0.7) 100%)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        borderRadius: 2.5,
        p: 2,
        boxShadow: 'inset 0 0 25px rgba(0, 0, 0, 0.5)',
      }}
    >
      {/* Header Badge */}
      <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography
          variant="caption"
          sx={{
            fontWeight: 800,
            textTransform: 'uppercase',
            color: '#38bdf8',
            letterSpacing: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
          }}
        >
          <AutoAwesomeIcon sx={{ fontSize: 16 }} /> Xem Trước Nhân Vật
        </Typography>

        <Chip
          label={heroClass === 'knight' ? 'Hiệp Sĩ' : heroClass === 'ranger' ? 'Xạ Thủ' : 'Đấu Sĩ'}
          size="small"
          sx={{
            backgroundColor: 'rgba(56, 189, 248, 0.15)',
            color: '#38bdf8',
            fontWeight: 700,
            fontSize: '0.72rem',
            border: '1px solid rgba(56, 189, 248, 0.3)',
          }}
        />
      </Box>

      {/* Canvas Viewport */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 240,
          height: 190,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <canvas
          ref={canvasRef}
          width={240}
          height={190}
          style={{
            width: '100%',
            height: '100%',
            imageRendering: 'pixelated',
          }}
        />
      </Box>

      {/* Class Selector & Attack Test Buttons */}
      <Stack direction="row" spacing={1} sx={{ mt: 1, width: '100%', justifyContent: 'center' }}>
        <ButtonGroup size="small" variant="outlined" sx={{ '& .MuiButton-root': { py: 0.5, px: 1, fontSize: '0.75rem' } }}>
          <Button
            variant={heroClass === 'knight' ? 'contained' : 'outlined'}
            onClick={() => setHeroClass('knight')}
            sx={{ fontWeight: 700 }}
          >
            Hiệp Sĩ
          </Button>
          <Button
            variant={heroClass === 'ranger' ? 'contained' : 'outlined'}
            onClick={() => setHeroClass('ranger')}
            sx={{ fontWeight: 700 }}
          >
            Xạ Thủ
          </Button>
          <Button
            variant={heroClass === 'warrior' ? 'contained' : 'outlined'}
            onClick={() => setHeroClass('warrior')}
            sx={{ fontWeight: 700 }}
          >
            Đấu Sĩ
          </Button>
        </ButtonGroup>
      </Stack>

      {/* Action Button: Trigger Attack / Test Strike */}
      <Button
        variant="contained"
        fullWidth
        size="small"
        startIcon={<SportsKabaddiIcon />}
        onClick={handleTriggerAttack}
        sx={{
          mt: 1.5,
          fontWeight: 800,
          fontSize: '0.8rem',
          background: isAttacking
            ? 'linear-gradient(90deg, #ef4444, #b91c1c)'
            : 'linear-gradient(90deg, #0284c7, #0369a1)',
          boxShadow: '0 4px 12px rgba(2, 132, 199, 0.4)',
          '&:hover': {
            background: 'linear-gradient(90deg, #0369a1, #075985)',
          },
        }}
      >
        {isAttacking ? 'Đang Xuất Chiêu... ⚔️' : '⚔️ Thử Đòn Đánh Vũ Khí'}
      </Button>

      {/* Active Weapon & Accessory Overview Mini-Panel */}
      <Box
        sx={{
          width: '100%',
          mt: 1.5,
          p: 1.25,
          borderRadius: 1.5,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <Stack spacing={0.75}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <FlashOnIcon sx={{ fontSize: 14, color: '#f59e0b' }} /> Vũ khí:
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#f8fafc' }} noWrap>
              {weaponItem?.nameVi || 'Chưa trang bị'}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <ShieldIcon sx={{ fontSize: 14, color: '#38bdf8' }} /> Phụ kiện:
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#38bdf8' }} noWrap>
              {accessoryItem?.nameVi || 'Chưa trang bị'}
            </Typography>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
};
