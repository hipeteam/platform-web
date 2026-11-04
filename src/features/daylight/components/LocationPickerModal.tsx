import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Typography,
  CircularProgress,
  Alert,
  Divider,
  useTheme,
} from '@mui/material';
import {
  MyLocation as GpsIcon,
  LocationCity as CityIcon,
  Check as CheckIcon,
} from '@mui/icons-material';
import {
  UserLocation,
  POPULAR_LOCATIONS,
  getBrowserGeolocation,
  saveStoredLocation,
} from '../services/locationService';
import { Language } from '../types/daylight.types';

interface LocationPickerModalProps {
  open: boolean;
  onClose: () => void;
  currentLocation: UserLocation;
  onSelectLocation: (loc: UserLocation) => void;
  lang: Language;
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  open,
  onClose,
  currentLocation,
  onSelectLocation,
  lang,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [gpsLoading, setGpsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUseGPS = async () => {
    setGpsLoading(true);
    setErrorMsg(null);
    try {
      const loc = await getBrowserGeolocation();
      saveStoredLocation(loc);
      onSelectLocation(loc);
      onClose();
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 1) {
        setErrorMsg(
          lang === 'vi'
            ? 'Quyền truy cập vị trí bị từ chối. Vui lòng cho phép quyền trong cài đặt trình duyệt hoặc chọn thành phố bên dưới.'
            : 'Location permission denied. Please allow location in browser settings or choose a city below.'
        );
      } else {
        setErrorMsg(
          lang === 'vi'
            ? 'Không thể lấy tọa độ GPS tự động. Vui lòng chọn thành phố bên dưới.'
            : 'Unable to acquire GPS coordinates. Please select a city below.'
        );
      }
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSelectCity = (loc: UserLocation) => {
    saveStoredLocation(loc);
    onSelectLocation(loc);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '20px',
          backgroundColor: isDark ? 'rgba(17, 27, 46, 0.95)' : 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
          p: 1,
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>
        {lang === 'vi' ? 'Chọn vị trí thời tiết' : 'Select Location'}
      </DialogTitle>

      <DialogContent>
        {errorMsg && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px', fontSize: '0.8rem' }}>
            {errorMsg}
          </Alert>
        )}

        {/* GPS Quick Action */}
        <Button
          fullWidth
          variant="contained"
          color="primary"
          startIcon={gpsLoading ? <CircularProgress size={18} color="inherit" /> : <GpsIcon />}
          onClick={handleUseGPS}
          disabled={gpsLoading}
          sx={{
            borderRadius: '12px',
            py: 1.2,
            mb: 2.5,
            fontWeight: 700,
            boxShadow: '0 4px 14px rgba(62, 91, 163, 0.25)',
          }}
        >
          {gpsLoading
            ? lang === 'vi'
              ? 'Đang định vị GPS...'
              : 'Acquiring GPS...'
            : lang === 'vi'
            ? 'Lấy vị trí thực tế của tôi (GPS)'
            : 'Use My Real Location (GPS)'}
        </Button>

        <Divider sx={{ mb: 1.5 }}>
          <Typography variant="caption" sx={{ color: theme.palette.text.secondary }}>
            {lang === 'vi' ? 'HOẶC CHỌN THÀNH PHỐ' : 'OR CHOOSE CITY'}
          </Typography>
        </Divider>

        {/* City list */}
        <List sx={{ maxHeight: 280, overflowY: 'auto' }}>
          {POPULAR_LOCATIONS.map((loc) => {
            const isSelected =
              Math.abs(loc.latitude - currentLocation.latitude) < 0.1 &&
              Math.abs(loc.longitude - currentLocation.longitude) < 0.1;
            return (
              <ListItem key={loc.city} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => handleSelectCity(loc)}
                  sx={{
                    borderRadius: '10px',
                    bgcolor: isSelected
                      ? isDark
                        ? 'rgba(96, 165, 250, 0.15)'
                        : 'rgba(62, 91, 163, 0.08)'
                      : 'transparent',
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: isSelected ? theme.palette.primary.main : 'inherit' }}>
                    <CityIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={loc.city}
                    secondary={loc.country}
                    primaryTypographyProps={{ fontWeight: isSelected ? 700 : 500 }}
                  />
                  {isSelected && <CheckIcon color="primary" fontSize="small" />}
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ borderRadius: '8px', color: theme.palette.text.secondary }}>
          {lang === 'vi' ? 'Đóng' : 'Close'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
