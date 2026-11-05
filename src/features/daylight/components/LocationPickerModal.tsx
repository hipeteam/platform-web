import { useState, useMemo, useEffect } from 'react';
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
  TextField,
  InputAdornment,
  Chip,
  Box,
} from '@mui/material';
import {
  MyLocation as GpsIcon,
  LocationCity as CityIcon,
  Check as CheckIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  NearMe as DistrictIcon,
} from '@mui/icons-material';
import {
  UserLocation,
  POPULAR_LOCATIONS,
  getBrowserGeolocation,
  saveStoredLocation,
  searchOnlineLocations,
} from '../services/locationService';
import { Language } from '../types/daylight.types';

interface LocationPickerModalProps {
  open: boolean;
  onClose: () => void;
  currentLocation: UserLocation;
  onSelectLocation: (loc: UserLocation) => void;
  lang: Language;
}

type RegionFilter = 'all' | 'hcm' | 'hanoi' | 'danang';

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  open,
  onClose,
  currentLocation,
  onSelectLocation,
  lang,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<RegionFilter>('all');
  const [onlineResults, setOnlineResults] = useState<UserLocation[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Online search with 400ms debounce
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query || query.length < 2) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingOnline(true);
      try {
        const results = await searchOnlineLocations(query);
        setOnlineResults(results);
      } catch (_err: unknown) {
        setOnlineResults([]);
      } finally {
        setIsSearchingOnline(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter local popular locations
  const filteredLocalLocations = useMemo(() => {
    let list = POPULAR_LOCATIONS;
    if (selectedRegion !== 'all') {
      list = list.filter((loc) => loc.group === selectedRegion);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (loc) =>
          loc.city.toLowerCase().includes(q) ||
          loc.country.toLowerCase().includes(q) ||
          (loc.district && loc.district.toLowerCase().includes(q))
      );
    }
    return list;
  }, [selectedRegion, searchQuery]);

  const handleUseGPS = async () => {
    setGpsLoading(true);
    setErrorMsg(null);
    try {
      const loc = await getBrowserGeolocation();
      if (loc) {
        saveStoredLocation(loc);
        onSelectLocation(loc);
        onClose();
      } else {
        setErrorMsg(
          lang === 'vi'
            ? 'Không thể lấy tọa độ GPS tự động. Vui lòng chọn quận/phường bên dưới.'
            : 'Unable to acquire GPS coordinates. Please select a ward/district below.'
        );
      }
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 1) {
        setErrorMsg(
          lang === 'vi'
            ? 'Quyền truy cập vị trí bị từ chối. Vui lòng cho phép quyền trong cài đặt trình duyệt hoặc chọn quận/thành phố bên dưới.'
            : 'Location permission denied. Please allow location in browser settings or choose a district below.'
        );
      } else {
        setErrorMsg(
          lang === 'vi'
            ? 'Không thể lấy tọa độ GPS tự động. Vui lòng chọn quận/thành phố bên dưới.'
            : 'Unable to acquire GPS coordinates. Please select a district below.'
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
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '20px',
          backgroundColor: isDark ? 'rgba(17, 27, 46, 0.95)' : 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
          p: { xs: 0.5, sm: 1 },
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800, pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>{lang === 'vi' ? 'Chọn quận / thành phố thời tiết' : 'Select Weather Location / District'}</span>
      </DialogTitle>

      <DialogContent sx={{ pt: 1 }}>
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
            py: 1.1,
            mb: 2,
            fontWeight: 700,
            boxShadow: '0 4px 14px rgba(62, 91, 163, 0.25)',
          }}
        >
          {gpsLoading
            ? lang === 'vi'
              ? 'Đang định vị GPS chính xác...'
              : 'Acquiring GPS...'
            : lang === 'vi'
            ? 'Lấy vị trí GPS chính xác của tôi (Tự động theo quận)'
            : 'Use My Real Location (GPS with District)'}
        </Button>

        {/* Search District / City Input */}
        <TextField
          fullWidth
          size="small"
          placeholder={lang === 'vi' ? 'Tìm nhanh quận, huyện hoặc thành phố (vd: Quận 1, Cầu Giấy...)' : 'Search district or city...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: theme.palette.text.secondary }} />
              </InputAdornment>
            ),
            endAdornment: searchQuery ? (
              <InputAdornment position="end">
                <Button
                  size="small"
                  onClick={() => setSearchQuery('')}
                  sx={{ minWidth: 'auto', p: 0.5, color: theme.palette.text.secondary }}
                >
                  <ClearIcon fontSize="small" />
                </Button>
              </InputAdornment>
            ) : null,
          }}
          sx={{ mb: 1.5 }}
        />

        {/* Region Filter Chips */}
        <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap', mb: 2 }}>
          <Chip
            label={lang === 'vi' ? 'Tất cả' : 'All'}
            size="small"
            clickable
            color={selectedRegion === 'all' ? 'primary' : 'default'}
            variant={selectedRegion === 'all' ? 'filled' : 'outlined'}
            onClick={() => setSelectedRegion('all')}
          />
          <Chip
            label={lang === 'vi' ? 'TP. Hồ Chí Minh (Các quận)' : 'HCMC Districts'}
            size="small"
            clickable
            color={selectedRegion === 'hcm' ? 'primary' : 'default'}
            variant={selectedRegion === 'hcm' ? 'filled' : 'outlined'}
            onClick={() => setSelectedRegion('hcm')}
          />
          <Chip
            label={lang === 'vi' ? 'Hà Nội (Các quận)' : 'Hanoi Districts'}
            size="small"
            clickable
            color={selectedRegion === 'hanoi' ? 'primary' : 'default'}
            variant={selectedRegion === 'hanoi' ? 'filled' : 'outlined'}
            onClick={() => setSelectedRegion('hanoi')}
          />
          <Chip
            label="Đà Nẵng"
            size="small"
            clickable
            color={selectedRegion === 'danang' ? 'primary' : 'default'}
            variant={selectedRegion === 'danang' ? 'filled' : 'outlined'}
            onClick={() => setSelectedRegion('danang')}
          />
        </Box>

        <Divider sx={{ mb: 1.5 }}>
          <Typography variant="caption" sx={{ color: theme.palette.text.secondary }}>
            {searchQuery
              ? lang === 'vi'
                ? 'KẾT QUẢ TÌM KIẾM THEO TỌA ĐỘ OPEN-METEO'
                : 'SEARCH RESULTS'
              : lang === 'vi'
              ? 'DANH SÁCH QUẬN & THÀNH PHỐ'
              : 'DISTRICTS & CITIES'}
          </Typography>
        </Divider>

        {/* List of locations */}
        <List sx={{ maxHeight: 290, overflowY: 'auto' }}>
          {/* Online search results if available */}
          {onlineResults.length > 0 && (
            <>
              {onlineResults.map((loc, idx) => (
                <ListItem key={`online-${loc.city}-${idx}`} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    onClick={() => handleSelectCity(loc)}
                    sx={{
                      borderRadius: '10px',
                      border: '1px dashed rgba(56, 189, 248, 0.4)',
                      bgcolor: isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(56, 189, 248, 0.04)',
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36, color: '#0ea5e9' }}>
                      <DistrictIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={loc.city}
                      secondary={lang === 'vi' ? 'Kết quả tìm kiếm trực tuyến OpenStreetMap' : 'Online search result'}
                      primaryTypographyProps={{ fontWeight: 600, fontSize: '0.88rem' }}
                      secondaryTypographyProps={{ fontSize: '0.72rem' }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
              <Divider sx={{ my: 1 }} />
            </>
          )}

          {isSearchingOnline && (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 1, gap: 1 }}>
              <CircularProgress size={16} />
              <Typography variant="caption" sx={{ color: theme.palette.text.secondary }}>
                {lang === 'vi' ? 'Đang tìm kiếm tọa độ...' : 'Searching coordinates...'}
              </Typography>
            </Box>
          )}

          {filteredLocalLocations.map((loc) => {
            const isSelected =
              Math.abs(loc.latitude - currentLocation.latitude) < 0.03 &&
              Math.abs(loc.longitude - currentLocation.longitude) < 0.03;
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
                    {loc.district ? <DistrictIcon fontSize="small" sx={{ color: '#0ea5e9' }} /> : <CityIcon fontSize="small" />}
                  </ListItemIcon>
                  <ListItemText
                    primary={loc.city}
                    secondary={loc.country}
                    primaryTypographyProps={{ fontWeight: isSelected ? 700 : 500, fontSize: '0.88rem' }}
                    secondaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                  {isSelected && <CheckIcon color="primary" fontSize="small" />}
                </ListItemButton>
              </ListItem>
            );
          })}

          {filteredLocalLocations.length === 0 && onlineResults.length === 0 && !isSearchingOnline && (
            <Box sx={{ py: 3, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
                {lang === 'vi' ? 'Không tìm thấy kết quả phù hợp. Hãy thử tìm từ khóa khác.' : 'No locations found.'}
              </Typography>
            </Box>
          )}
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
