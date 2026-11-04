export interface UserLocation {
  latitude: number;
  longitude: number;
  city: string;
  country: string;
  district?: string;
  ward?: string;
  group?: 'hcm' | 'hanoi' | 'danang' | 'other' | 'world';
  isCustom?: boolean;
}

/**
 * Vị trí mặc định: Phường Tân Sơn Hòa, Quận Tân Bình, TP.HCM
 * (Phường mới sáp nhập từ Phường 1, 2, 3 Tân Bình - Trung tâm Lê Văn Sỹ / Hoàng Văn Thụ / Sân Bay)
 */
export const DEFAULT_LOCATION: UserLocation = {
  city: 'Phường Tân Sơn Hòa, Tân Bình, TP.HCM',
  country: 'Việt Nam',
  latitude: 10.7938,
  longitude: 106.6622,
  district: 'Tân Bình',
  ward: 'Tân Sơn Hòa',
  group: 'hcm',
};

export const POPULAR_LOCATIONS: UserLocation[] = [
  // ==========================================
  // TP. HỒ CHÍ MINH - CÁC PHƯỜNG MỚI SÁP NHẬP
  // ==========================================
  // 1. Quận Tân Bình (6 phường mới sau sáp nhập)
  { city: 'P. Tân Sơn Hòa, Tân Bình, TP.HCM', country: 'Việt Nam', latitude: 10.7938, longitude: 106.6622, district: 'Tân Bình', ward: 'Tân Sơn Hòa', group: 'hcm' },
  { city: 'P. Tân Sơn Nhất, Tân Bình, TP.HCM', country: 'Việt Nam', latitude: 10.8035, longitude: 106.6625, district: 'Tân Bình', ward: 'Tân Sơn Nhất', group: 'hcm' },
  { city: 'P. Tân Bình, Tân Bình, TP.HCM', country: 'Việt Nam', latitude: 10.7985, longitude: 106.6455, district: 'Tân Bình', ward: 'Tân Bình', group: 'hcm' },
  { city: 'P. Bảy Hiền, Tân Bình, TP.HCM', country: 'Việt Nam', latitude: 10.7892, longitude: 106.6548, district: 'Tân Bình', ward: 'Bảy Hiền', group: 'hcm' },
  { city: 'P. Tân Hòa, Tân Bình, TP.HCM', country: 'Việt Nam', latitude: 10.7825, longitude: 106.6582, district: 'Tân Bình', ward: 'Tân Hòa', group: 'hcm' },
  { city: 'P. Tân Sơn, Tân Bình, TP.HCM', country: 'Việt Nam', latitude: 10.8245, longitude: 106.6385, district: 'Tân Bình', ward: 'Tân Sơn', group: 'hcm' },

  // 2. Quận 1 (4 phường mới sau sáp nhập)
  { city: 'P. Sài Gòn, Quận 1, TP.HCM', country: 'Việt Nam', latitude: 10.7769, longitude: 106.7009, district: 'Quận 1', ward: 'Sài Gòn', group: 'hcm' },
  { city: 'P. Bến Thành, Quận 1, TP.HCM', country: 'Việt Nam', latitude: 10.7725, longitude: 106.6965, district: 'Quận 1', ward: 'Bến Thành', group: 'hcm' },
  { city: 'P. Tân Định, Quận 1, TP.HCM', country: 'Việt Nam', latitude: 10.7915, longitude: 106.6895, district: 'Quận 1', ward: 'Tân Định', group: 'hcm' },
  { city: 'P. Cầu Ông Lãnh, Quận 1, TP.HCM', country: 'Việt Nam', latitude: 10.7635, longitude: 106.6945, district: 'Quận 1', ward: 'Cầu Ông Lãnh', group: 'hcm' },

  // 3. Quận 3 (3 phường mới sau sáp nhập)
  { city: 'P. Bàn Cờ, Quận 3, TP.HCM', country: 'Việt Nam', latitude: 10.7715, longitude: 106.6785, district: 'Quận 3', ward: 'Bàn Cờ', group: 'hcm' },
  { city: 'P. Xuân Hòa, Quận 3, TP.HCM', country: 'Việt Nam', latitude: 10.7865, longitude: 106.6912, district: 'Quận 3', ward: 'Xuân Hòa', group: 'hcm' },
  { city: 'P. Nhiêu Lộc, Quận 3, TP.HCM', country: 'Việt Nam', latitude: 10.7885, longitude: 106.6765, district: 'Quận 3', ward: 'Nhiêu Lộc', group: 'hcm' },

  // 4. Quận Phú Nhuận (3 phường mới sau sáp nhập)
  { city: 'P. Đức Nhuận, Phú Nhuận, TP.HCM', country: 'Việt Nam', latitude: 10.8065, longitude: 106.6825, district: 'Phú Nhuận', ward: 'Đức Nhuận', group: 'hcm' },
  { city: 'P. Cầu Kiệu, Phú Nhuận, TP.HCM', country: 'Việt Nam', latitude: 10.7955, longitude: 106.6845, district: 'Phú Nhuận', ward: 'Cầu Kiệu', group: 'hcm' },
  { city: 'P. Phú Nhuận, Phú Nhuận, TP.HCM', country: 'Việt Nam', latitude: 10.7925, longitude: 106.6755, district: 'Phú Nhuận', ward: 'Phú Nhuận', group: 'hcm' },

  // 5. Quận Bình Thạnh (5 phường mới sau sáp nhập)
  { city: 'P. Gia Định, Bình Thạnh, TP.HCM', country: 'Việt Nam', latitude: 10.8035, longitude: 106.6995, district: 'Bình Thạnh', ward: 'Gia Định', group: 'hcm' },
  { city: 'P. Bình Thạnh, Bình Thạnh, TP.HCM', country: 'Việt Nam', latitude: 10.8125, longitude: 106.7085, district: 'Bình Thạnh', ward: 'Bình Thạnh', group: 'hcm' },
  { city: 'P. Bình Lợi Trung, Bình Thạnh, TP.HCM', country: 'Việt Nam', latitude: 10.8265, longitude: 106.7045, district: 'Bình Thạnh', ward: 'Bình Lợi Trung', group: 'hcm' },
  { city: 'P. Thạnh Mỹ Tây, Bình Thạnh, TP.HCM', country: 'Việt Nam', latitude: 10.7965, longitude: 106.7225, district: 'Bình Thạnh', ward: 'Thạnh Mỹ Tây', group: 'hcm' },
  { city: 'P. Bình Quới, Bình Thạnh, TP.HCM', country: 'Việt Nam', latitude: 10.8355, longitude: 106.7325, district: 'Bình Thạnh', ward: 'Bình Quới', group: 'hcm' },

  // 6. Các quận/thành phố khác thuộc TP.HCM
  { city: 'Quận 7, TP.HCM', country: 'Việt Nam', latitude: 10.7340, longitude: 106.7218, district: 'Quận 7', group: 'hcm' },
  { city: 'TP. Thủ Đức, TP.HCM', country: 'Việt Nam', latitude: 10.8494, longitude: 106.7537, district: 'Thủ Đức', group: 'hcm' },
  { city: 'Gò Vấp, TP.HCM', country: 'Việt Nam', latitude: 10.8388, longitude: 106.6653, district: 'Gò Vấp', group: 'hcm' },

  // ==========================================
  // HÀ NỘI & CÁC QUẬN TRỌNG ĐIỂM
  // ==========================================
  { city: 'Cầu Giấy, Hà Nội', country: 'Việt Nam', latitude: 21.0362, longitude: 105.7906, district: 'Cầu Giấy', group: 'hanoi' },
  { city: 'Hoàn Kiếm, Hà Nội', country: 'Việt Nam', latitude: 21.0285, longitude: 105.8542, district: 'Hoàn Kiếm', group: 'hanoi' },
  { city: 'Đống Đa, Hà Nội', country: 'Việt Nam', latitude: 21.0180, longitude: 105.8299, district: 'Đống Đa', group: 'hanoi' },
  { city: 'Ba Đình, Hà Nội', country: 'Việt Nam', latitude: 21.0341, longitude: 105.8239, district: 'Ba Đình', group: 'hanoi' },
  { city: 'Nam Từ Liêm, Hà Nội', country: 'Việt Nam', latitude: 21.0135, longitude: 105.7645, district: 'Nam Từ Liêm', group: 'hanoi' },
  { city: 'Tây Hồ, Hà Nội', country: 'Việt Nam', latitude: 21.0717, longitude: 105.8235, district: 'Tây Hồ', group: 'hanoi' },
  { city: 'Thanh Xuân, Hà Nội', country: 'Việt Nam', latitude: 20.9981, longitude: 105.8124, district: 'Thanh Xuân', group: 'hanoi' },

  // ==========================================
  // ĐÀ NẴNG
  // ==========================================
  { city: 'Hải Châu, Đà Nẵng', country: 'Việt Nam', latitude: 16.0471, longitude: 108.2197, district: 'Hải Châu', group: 'danang' },
  { city: 'Sơn Trà, Đà Nẵng', country: 'Việt Nam', latitude: 16.0825, longitude: 108.2432, district: 'Sơn Trà', group: 'danang' },
  { city: 'Ngũ Hành Sơn, Đà Nẵng', country: 'Việt Nam', latitude: 16.0229, longitude: 108.2514, district: 'Ngũ Hành Sơn', group: 'danang' },

  // ==========================================
  // CÁC TỈNH THÀNH LỚN
  // ==========================================
  { city: 'Hải Phòng', country: 'Việt Nam', latitude: 20.8449, longitude: 106.6881, group: 'other' },
  { city: 'Cần Thơ', country: 'Việt Nam', latitude: 10.0452, longitude: 105.7469, group: 'other' },
  { city: 'Nha Trang', country: 'Việt Nam', latitude: 12.2388, longitude: 109.1967, group: 'other' },
  { city: 'Đà Lạt', country: 'Việt Nam', latitude: 11.9404, longitude: 108.4583, group: 'other' },
  { city: 'Vũng Tàu', country: 'Việt Nam', latitude: 10.3460, longitude: 107.0843, group: 'other' },

  // ==========================================
  // QUỐC TẾ
  // ==========================================
  { city: 'Tokyo', country: 'Nhật Bản', latitude: 35.6762, longitude: 139.6503, group: 'world' },
  { city: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, group: 'world' },
  { city: 'Seoul', country: 'Hàn Quốc', latitude: 37.5665, longitude: 126.9780, group: 'world' },
];

/**
 * Reverse geocode coordinates to City & District/Ward Name using free client-side API
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=vi`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Geocode failed');
    const data = await res.json();
    const city = data.city || data.principalSubdivision;
    const locality = data.locality;
    if (locality && city && locality !== city) {
      return `${locality}, ${city}`;
    }
    return city || locality || 'Vị trí hiện tại';
  } catch {
    return 'Vị trí hiện tại';
  }
}

/**
 * Free online search for any district / town / ward via Nominatim OpenStreetMap (0đ, No API key)
 */
export async function searchOnlineLocations(query: string): Promise<UserLocation[]> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return [];

  try {
    const encoded = encodeURIComponent(trimmed);
    const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&countrycodes=vn&format=json&limit=8`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const items = await res.json();
    if (!Array.isArray(items)) return [];

    return items.map((item: { display_name: string; lat: string; lon: string }) => {
      const parts = item.display_name.split(',').map((p) => p.trim());
      const shortCity = parts.slice(0, 3).join(', ');
      return {
        city: shortCity,
        country: 'Việt Nam',
        latitude: parseFloat(item.lat),
        longitude: parseFloat(item.lon),
        isCustom: true,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Read stored location with fallback to default Tân Sơn Hòa
 */
export function getStoredLocation(): UserLocation {
  try {
    const raw = localStorage.getItem('daylight_user_location_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_LOCATION;
}

export function saveStoredLocation(location: UserLocation): void {
  try {
    localStorage.setItem('daylight_user_location_v2', JSON.stringify(location));
  } catch {
    // ignore
  }
}

export function getBrowserGeolocation(): Promise<UserLocation | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const name = await reverseGeocode(lat, lng);
        resolve({
          latitude: lat,
          longitude: lng,
          city: name,
          country: 'Việt Nam',
          isCustom: true,
        });
      },
      () => {
        resolve(null);
      },
      { timeout: 7000, enableHighAccuracy: false }
    );
  });
}
