import React, { useState, useRef, useMemo } from 'react';
import { Box, Button, Typography, Chip, Tooltip, IconButton } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import type { PlayerBeast, BeastElement } from '../types/beast.types';
import { BEAST_CATALOG, ELEMENT_CONFIG, ROLE_CONFIG, RARITY_CONFIG, GROUP_CONFIG } from '../services/beastCatalog';
import { ELEMENT_CHART } from '../services/combatDamageEngine';
import { evaluateSlotPlacement, autoArrangeTeam } from '../services/tacticalPositionEvaluator';
import { MythicBeastVisual } from './MythicBeastVisual';

function getElementAdvantageTooltip(element: BeastElement): string {
  const chart = ELEMENT_CHART[element];
  const elemCfg = ELEMENT_CONFIG[element];
  if (!chart || !elemCfg) return elemCfg?.label || '';
  const strongStr = chart.strongAgainst.map((e) => ELEMENT_CONFIG[e]?.label || e).join(', ');
  const weakStr = chart.weakAgainst.map((e) => ELEMENT_CONFIG[e]?.label || e).join(', ');
  return `Hệ ${elemCfg.label} ${elemCfg.icon}: Khắc ${strongStr} (+40% ST) · Yếu trước ${weakStr} (-25% ST)`;
}

export interface TacticalFormationBoardProps {
  /** Array of 8 slots (0-3: Front row, 4-7: Back row). Null indicates empty slot. */
  teamSlots: (PlayerBeast | null)[];
  beasts: PlayerBeast[];
  selectedSlot?: number | null;
  onSelectSlot?: (slotIndex: number) => void;
  onSelectBeast?: (beast: PlayerBeast) => void;
  onReorderSlots: (fromSlot: number, toSlot: number) => void;
  onPlaceBeast: (beastId: string, targetSlot: number) => void;
  onRemoveFromTeam: (beastId: string) => void;
  onAutoArrange?: (newSlots: (PlayerBeast | null)[]) => void;
  compact?: boolean;
  readOnly?: boolean;
}

interface DragSession {
  beastId: string;
  fromSlot: number | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  moved: boolean;
}

export const TacticalFormationBoard: React.FC<TacticalFormationBoardProps> = ({
  teamSlots,
  beasts,
  selectedSlot,
  onSelectSlot,
  onSelectBeast,
  onReorderSlots,
  onPlaceBeast,
  onRemoveFromTeam,
  compact = false,
  readOnly = false,
  onAutoArrange,
}) => {
  const [dragSession, setDragSession] = useState<DragSession | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);
  const [hoverDropSlot, setHoverDropSlot] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Pad team slots to exactly 8 entries (4 front, 4 back)
  const slots: (PlayerBeast | null)[] = useMemo(() => {
    const list = [...teamSlots];
    while (list.length < 8) list.push(null);
    return list.slice(0, 8);
  }, [teamSlots]);

  const activeCount = useMemo(() => slots.filter(Boolean).length, [slots]);
  const frontCount = useMemo(() => slots.slice(0, 4).filter(Boolean).length, [slots]);
  const backCount = useMemo(() => slots.slice(4, 8).filter(Boolean).length, [slots]);

  // Find slot index from client coordinates
  const handleAutoArrange = () => {
    const arranged = autoArrangeTeam(slots);
    if (onAutoArrange) {
      onAutoArrange(arranged);
    }
  };

  const getSlotFromPoint = (clientX: number, clientY: number): number | null => {
    if (!containerRef.current) return null;
    const elements = document.elementsFromPoint(clientX, clientY);
    for (const el of elements) {
      const slotAttr = el.getAttribute('data-formation-slot');
      if (slotAttr !== null) {
        const parsed = parseInt(slotAttr, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed < 8) return parsed;
      }
    }
    return null;
  };

  const startDrag = (event: React.PointerEvent, beastId: string, fromSlot: number | null) => {
    if (readOnly) return;
    if (event.button !== 0) return; // Only primary button
    event.preventDefault();
    event.stopPropagation();

    const newSession: DragSession = {
      beastId,
      fromSlot,
      startX: event.clientX,
      startY: event.clientY,
      currentX: event.clientX,
      currentY: event.clientY,
      moved: false,
    };
    dragSessionRef.current = newSession;
    setDragSession(newSession);

    const onMove = (moveEvent: PointerEvent) => {
      const dx = Math.abs(moveEvent.clientX - newSession.startX);
      const dy = Math.abs(moveEvent.clientY - newSession.startY);
      const hasMoved = dx > 4 || dy > 4;

      const updated: DragSession = {
        ...newSession,
        currentX: moveEvent.clientX,
        currentY: moveEvent.clientY,
        moved: hasMoved || (dragSessionRef.current?.moved ?? false),
      };
      dragSessionRef.current = updated;
      setDragSession(updated);

      if (hasMoved) {
        const target = getSlotFromPoint(moveEvent.clientX, moveEvent.clientY);
        setHoverDropSlot(target);
      }
    };

    const onUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);

      const session = dragSessionRef.current;
      dragSessionRef.current = null;
      setDragSession(null);
      setHoverDropSlot(null);

      if (!session) return;

      const targetSlot = getSlotFromPoint(upEvent.clientX, upEvent.clientY);
      if (!session.moved) {
        // Tap / click action
        if (session.fromSlot !== null) {
          onSelectSlot?.(session.fromSlot);
          const b = slots[session.fromSlot];
          if (b) onSelectBeast?.(b);
        }
      } else if (targetSlot !== null) {
        if (session.fromSlot !== null) {
          if (session.fromSlot !== targetSlot) {
            onReorderSlots(session.fromSlot, targetSlot);
          }
        } else {
          onPlaceBeast(session.beastId, targetSlot);
        }
      }
    };

    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
  };

  const draggedBeast = useMemo(() => {
    if (!dragSession) return null;
    return beasts.find((b) => b.instanceId === dragSession.beastId) || null;
  }, [dragSession, beasts]);

  const renderSlot = (slotIdx: number) => {
    const beast = slots[slotIdx];
    const isFront = slotIdx < 4;
    const isSelected = selectedSlot === slotIdx;
    const isHovered = hoverDropSlot === slotIdx;
    const species = beast ? BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard : null;
    const elemCfg = species ? ELEMENT_CONFIG[species.element] : null;
    const roleCfg = species ? ROLE_CONFIG[species.role] : null;
    const rarityCfg = species ? RARITY_CONFIG[species.rarity] : null;
    const slotEval = species ? evaluateSlotPlacement(species, slotIdx) : null;

    return (
      <Box
        key={slotIdx}
        data-formation-slot={slotIdx}
        role="button"
        tabIndex={0}
        onPointerDown={beast ? (e) => startDrag(e, beast.instanceId, slotIdx) : undefined}
        onClick={() => {
          if (!readOnly) onSelectSlot?.(slotIdx);
          if (beast && onSelectBeast) onSelectBeast(beast);
        }}
        sx={{
          flex: 1,
          minWidth: 0,
          p: compact ? '4px 2px' : { xs: '6px 3px', sm: '8px 5px' },
          borderRadius: 2,
          position: 'relative',
          cursor: beast ? (readOnly ? 'default' : 'grab') : 'pointer',
          userSelect: 'none',
          touchAction: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
          bgcolor: isHovered
            ? 'rgba(34, 197, 94, 0.22)'
            : isSelected
              ? 'rgba(250, 204, 21, 0.16)'
              : beast
                ? 'rgba(15, 23, 42, 0.82)'
                : 'rgba(255, 255, 255, 0.02)',
          border: isHovered
            ? '1.5px solid #4ade80'
            : isSelected
              ? '1.5px solid #facc15'
              : beast
                ? `1.5px solid ${rarityCfg?.color || elemCfg?.color || 'rgba(56, 189, 248, 0.4)'}`
                : '1px dashed rgba(148, 163, 184, 0.25)',
          boxShadow: isHovered
            ? '0 0 16px rgba(74, 222, 128, 0.45)'
            : isSelected
              ? '0 0 14px rgba(250, 204, 21, 0.35)'
              : beast
                ? `0 2px 10px rgba(0,0,0,0.5), 0 0 10px ${rarityCfg?.glow || 'transparent'}`
                : 'none',
          minHeight: compact ? 66 : { xs: 102, sm: 118 },
          '&:hover': {
            borderColor: isHovered ? '#4ade80' : isSelected ? '#facc15' : beast ? (rarityCfg?.color || elemCfg?.color || '#38bdf8') : 'rgba(255,255,255,0.45)',
            bgcolor: beast ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.05)',
            transform: 'translateY(-1px)',
          },
        }}
      >
        {/* Slot Number Pill */}
        <Box
          sx={{
            position: 'absolute',
            top: 3,
            left: 4,
            px: 0.5,
            py: 0.1,
            borderRadius: 0.8,
            bgcolor: 'rgba(0,0,0,0.65)',
            fontSize: '0.62rem',
            fontWeight: 900,
            color: isFront ? '#7dd3fc' : '#c084fc',
            lineHeight: 1,
            zIndex: 1,
          }}
        >
          {slotIdx + 1}
        </Box>

        {/* Slot Status / Beast Content */}
        {!beast || !species ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 0.5 }}>
            <Typography sx={{ fontSize: compact ? 18 : 26, opacity: 0.18, userSelect: 'none', mb: 0.2 }}>
              {isFront ? '🛡️' : '🏹'}
            </Typography>
            <Typography variant="caption" sx={{ color: isHovered ? '#4ade80' : '#64748b', fontWeight: 800, fontSize: compact ? '0.6rem' : '0.68rem' }}>
              {isHovered ? '✓ Thả vào' : (isFront ? 'Ô Trước' : 'Ô Sau')}
            </Typography>
          </Box>
        ) : (
          <>
            {/* Placement Evaluation Badge */}
            {slotEval && (
              <Tooltip title={slotEval.advice} arrow>
                <Box
                  sx={{
                    position: 'absolute',
                    top: 2,
                    left: 24,
                    fontSize: '0.62rem',
                    fontWeight: 900,
                    px: 0.4,
                    py: 0.1,
                    borderRadius: 1,
                    bgcolor: slotEval.isWarning ? 'rgba(239, 68, 68, 0.85)' : 'rgba(34, 197, 94, 0.85)',
                    color: '#ffffff',
                    cursor: 'help',
                    lineHeight: 1,
                    zIndex: 2,
                  }}
                >
                  {slotEval.isWarning ? '⚠️' : '✓'}
                </Box>
              </Tooltip>
            )}

            {/* Remove Button */}
            {!readOnly && activeCount > 1 && (
              <IconButton
                size="small"
                aria-label={`Bỏ ${beast.nickname || species.name} khỏi đội`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveFromTeam(beast.instanceId);
                }}
                sx={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: 18,
                  height: 18,
                  p: 0,
                  bgcolor: 'rgba(239, 68, 68, 0.85)',
                  color: '#ffffff',
                  fontSize: '0.65rem',
                  '&:hover': { bgcolor: '#ef4444' },
                }}
              >
                <CloseIcon sx={{ fontSize: 13 }} />
              </IconButton>
            )}

            {/* 3D Beast Representation */}
            <Box sx={{ height: compact ? 42 : 68, display: 'grid', placeItems: 'center', pointerEvents: 'none', my: 0.2 }}>
              <MythicBeastVisual
                speciesId={beast.speciesId}
                element={species.element}
                stage={species.stage}
                level={beast.level}
                rarity={species.rarity}
                isShiny={beast.isShiny}
                variant={beast.variant}
                size={compact ? 42 : 68}
              />
            </Box>

            {/* Beast Name */}
            <Typography
              variant="caption"
              sx={{
                width: '100%',
                maxWidth: '100%',
                fontWeight: 800,
                color: '#f8fafc',
                fontSize: compact ? '0.6rem' : { xs: '0.64rem', sm: '0.72rem' },
                lineHeight: 1.15,
                textAlign: 'center',
                px: 0.2,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                minHeight: { xs: 26, sm: 30 },
              }}
            >
              {beast.nickname || species.name}
            </Typography>

            {/* Rarity & Group Badge */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.3, my: 0.1 }}>
              <Box
                component="span"
                sx={{
                  fontSize: '0.48rem',
                  fontWeight: 900,
                  px: 0.35,
                  py: 0.02,
                  borderRadius: 0.5,
                  bgcolor: `${RARITY_CONFIG[species.rarity]?.color || '#94a3b8'}22`,
                  color: RARITY_CONFIG[species.rarity]?.color || '#cbd5e1',
                  border: `1px solid ${RARITY_CONFIG[species.rarity]?.color || '#94a3b8'}55`,
                  lineHeight: 1.1,
                }}
              >
                {RARITY_CONFIG[species.rarity]?.label || species.rarity}
              </Box>
              {species.group && GROUP_CONFIG[species.group] && (
                <Typography
                  variant="caption"
                  title={`Tộc: ${GROUP_CONFIG[species.group].label}`}
                  sx={{ fontSize: '0.55rem', lineHeight: 1 }}
                >
                  {GROUP_CONFIG[species.group].icon}
                </Typography>
              )}
            </Box>

            {/* Role & Element Badge with Tooltip */}
            <Tooltip
              title={`${roleCfg?.label || ''} · ${getElementAdvantageTooltip(species.element)}`}
              arrow
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.3,
                  mt: 0.2,
                  width: '100%',
                  whiteSpace: 'nowrap',
                  cursor: 'help',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: roleCfg?.color || '#38bdf8',
                    fontSize: { xs: '0.55rem', sm: '0.62rem' },
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    lineHeight: 1,
                  }}
                >
                  {roleCfg?.icon} {roleCfg?.label}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: '#eab308',
                    fontSize: { xs: '0.58rem', sm: '0.65rem' },
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                    lineHeight: 1,
                  }}
                >
                  ★{beast.stars || 1}
                </Typography>
              </Box>
            </Tooltip>
          </>
        )}
      </Box>
    );
  };

  return (
    <Box ref={containerRef} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {/* Board Header Bar */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: { xs: 0.8, sm: 1 },
          px: 0.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 900,
                color: '#f8fafc',
                fontSize: { xs: '0.8rem', sm: '0.86rem' },
                whiteSpace: 'nowrap',
              }}
            >
              ⚔️ Bàn Cờ Xuất Trận 4vs4
            </Typography>
            <Chip
              size="small"
              label={`${frontCount} Trước · ${backCount} Sau (${activeCount}/4 Thú)`}
              sx={{
                fontWeight: 800,
                fontSize: '0.65rem',
                height: 20,
                bgcolor: 'rgba(56, 189, 248, 0.15)',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                whiteSpace: 'nowrap',
              }}
            />
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: { xs: 'space-between', sm: 'flex-end' }, gap: 1 }}>
          {!readOnly && activeCount > 1 && (
            <Button
              size="small"
              variant="outlined"
              onClick={handleAutoArrange}
              sx={{
                py: 0.3,
                px: 1.2,
                fontSize: '0.68rem',
                fontWeight: 900,
                color: '#38bdf8',
                borderColor: 'rgba(56, 189, 248, 0.45)',
                bgcolor: 'rgba(56, 189, 248, 0.12)',
                borderRadius: 1.5,
                textTransform: 'none',
                minWidth: 0,
                height: 24,
                whiteSpace: 'nowrap',
                '&:hover': {
                  borderColor: '#38bdf8',
                  bgcolor: 'rgba(56, 189, 248, 0.25)',
                },
              }}
            >
              ⚡ Đội hình tối ưu
            </Button>
          )}
        </Box>
      </Box>

      {/* Grid Container (4x4: 4 Front + 4 Back) */}
      <Box
        sx={{
          p: { xs: 0.8, sm: 1.2 },
          borderRadius: 2.5,
          bgcolor: 'rgba(9, 14, 23, 0.75)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: 'inset 0 0 30px rgba(0,0,0,0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.2,
        }}
      >
        {/* Front Row (Ô 1 - 4) */}
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'baseline', mb: 0.6, px: 0.4 }}>
            <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 900, fontSize: '0.68rem', whiteSpace: 'nowrap' }}>
              🛡️ TIỀN TUYẾN
            </Typography>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: { xs: 0.5, sm: 0.8 } }}>
            {[0, 1, 2, 3].map(renderSlot)}
          </Box>
        </Box>

        {/* Tactical Glowing Divider */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, my: 0.2 }}>
          <Box sx={{ flex: 1, height: 1, background: 'linear-gradient(90deg, transparent, rgba(56, 189, 248, 0.4), transparent)' }} />
          <Box sx={{ flex: 1, height: 1, background: 'linear-gradient(90deg, transparent, rgba(192, 132, 252, 0.4), transparent)' }} />
        </Box>

        {/* Back Row (Ô 5 - 8) */}
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'baseline', mb: 0.6, px: 0.4 }}>
            <Typography variant="caption" sx={{ color: '#c084fc', fontWeight: 900, fontSize: '0.68rem', whiteSpace: 'nowrap' }}>
              🏹 HẬU CẦN
            </Typography>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: { xs: 0.5, sm: 0.8 } }}>
            {[4, 5, 6, 7].map(renderSlot)}
          </Box>
        </Box>
      </Box>

      {/* Reserve Bench: Owned Beasts not currently deployed */}
      {!readOnly && beasts.some((b) => !slots.some((s) => s?.instanceId === b.instanceId)) && (
        <Box sx={{ mt: 0.5, p: 1, borderRadius: 2, bgcolor: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.6, px: 0.2 }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800, fontSize: '0.68rem' }}>
              📦 Thú Dự Bị · Kéo vào ô cờ hoặc bấm để xuất trận ({beasts.filter((b) => !slots.some((s) => s?.instanceId === b.instanceId)).length})
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'flex',
              gap: 0.8,
              overflowX: 'auto',
              pb: 0.4,
              '::-webkit-scrollbar': { height: 4 },
              '::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.15)', borderRadius: 2 },
            }}
          >
            {beasts
              .filter((b) => !slots.some((s) => s?.instanceId === b.instanceId))
              .map((b) => {
                const sp = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
                const roleCfg = ROLE_CONFIG[sp.role];
                const elemCfg = ELEMENT_CONFIG[sp.element];
                const isDragging = dragSession?.beastId === b.instanceId;

                return (
                  <Box
                    key={b.instanceId}
                    component="button"
                    type="button"
                    onPointerDown={(e) => startDrag(e, b.instanceId, null)}
                    onClick={() => {
                      const emptyIdx = slots.findIndex((s) => !s);
                      if (emptyIdx >= 0 && activeCount < 4) {
                        onPlaceBeast(b.instanceId, emptyIdx);
                      } else if (selectedSlot !== null && selectedSlot !== undefined) {
                        onPlaceBeast(b.instanceId, selectedSlot);
                      }
                    }}
                    sx={{
                      minWidth: 78,
                      maxWidth: 90,
                      p: 0.6,
                      borderRadius: 1.8,
                      bgcolor: isDragging ? 'rgba(56, 189, 248, 0.2)' : 'rgba(8, 12, 20, 0.88)',
                      border: isDragging ? '1.5px dashed #38bdf8' : `1.2px solid ${RARITY_CONFIG[sp.rarity]?.color || 'rgba(148, 163, 184, 0.25)'}`,
                      boxShadow: isDragging ? 'none' : `0 2px 8px rgba(0,0,0,0.4), 0 0 6px ${RARITY_CONFIG[sp.rarity]?.glow || 'transparent'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      cursor: 'grab',
                      userSelect: 'none',
                      touchAction: 'none',
                      flexShrink: 0,
                      transition: 'transform 150ms ease, border-color 150ms ease',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        borderColor: RARITY_CONFIG[sp.rarity]?.color || '#38bdf8',
                        bgcolor: 'rgba(15, 23, 42, 0.95)',
                      },
                    }}
                  >
                    {/* Mini Rarity Tag */}
                    <Box
                      component="span"
                      sx={{
                        fontSize: '0.45rem',
                        fontWeight: 900,
                        px: 0.35,
                        py: 0.02,
                        borderRadius: 0.5,
                        bgcolor: `${RARITY_CONFIG[sp.rarity]?.color || '#94a3b8'}22`,
                        color: RARITY_CONFIG[sp.rarity]?.color || '#cbd5e1',
                        border: `1px solid ${RARITY_CONFIG[sp.rarity]?.color || '#94a3b8'}55`,
                        lineHeight: 1.1,
                        mb: 0.2,
                        alignSelf: 'flex-start',
                      }}
                    >
                      {RARITY_CONFIG[sp.rarity]?.label || sp.rarity}
                    </Box>
                    <Box sx={{ height: 38, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
                      <MythicBeastVisual
                        speciesId={b.speciesId}
                        element={sp.element}
                        stage={sp.stage}
                        level={b.level}
                        rarity={sp.rarity}
                        isShiny={b.isShiny}
                        variant={b.variant}
                        size={38}
                      />
                    </Box>
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{
                        color: '#f8fafc',
                        fontWeight: 800,
                        fontSize: '0.62rem',
                        maxWidth: '100%',
                        lineHeight: 1.15,
                        mt: 0.2,
                      }}
                    >
                      {b.nickname || sp.name}
                    </Typography>
                    <Tooltip title={`${roleCfg?.label || ''} · ${getElementAdvantageTooltip(sp.element)}`} arrow>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, mt: 0.1, cursor: 'help' }}>
                        <Typography variant="caption" sx={{ color: roleCfg?.color || '#38bdf8', fontSize: '0.55rem', fontWeight: 800 }}>
                          {roleCfg?.icon}
                        </Typography>
                        <Typography variant="caption" sx={{ color: elemCfg?.color || '#38bdf8', fontSize: '0.55rem', fontWeight: 800 }}>
                          Lv.{b.level}
                        </Typography>
                      </Box>
                    </Tooltip>
                  </Box>
                );
              })}
          </Box>
        </Box>
      )}

      {/* Floating Ghost Drag Item following cursor */}
      {dragSession && dragSession.moved && draggedBeast && (
        <Box
          sx={{
            position: 'fixed',
            left: dragSession.currentX,
            top: dragSession.currentY,
            transform: 'translate(-50%, -50%) scale(1.08)',
            pointerEvents: 'none',
            zIndex: 9999,
            p: 1,
            borderRadius: 2,
            bgcolor: 'rgba(15, 23, 42, 0.92)',
            border: '2px solid #38bdf8',
            boxShadow: '0 10px 30px rgba(0,0,0,0.7), 0 0 20px rgba(56,189,248,0.6)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: 0.9,
          }}
        >
          <Typography variant="caption" sx={{ color: '#f8fafc', fontWeight: 900, fontSize: '0.72rem' }}>
            {draggedBeast.nickname}
          </Typography>
          <Typography variant="caption" sx={{ color: '#38bdf8', fontSize: '0.6rem', fontWeight: 800 }}>
            {hoverDropSlot !== null ? `→ Ô ${hoverDropSlot + 1}` : 'Kéo vào ô cờ...'}
          </Typography>
        </Box>
      )}
    </Box>
  );
};
