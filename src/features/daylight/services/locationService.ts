export interface UserLocation {
  latitude: number;
  longitude: number;
  city: string;
  country: string;
  isCustom?: boolean;
}

export const DEFAULT_LOCATION: UserLocation = {
  city: 'TP. Hồ Chí Minh',
  country: 'Việt Nam',
  latitude: 10.8231,
  longitude: 106.6297,
};

export const POPULAR_LOCATIONS: UserLocation[] = [
  DEFAULT_LOCATION,
  { city: 'Hà Nội', country: 'Việt Nam', latitude: 21.0285, longitude: 105.8542 },
  { city: 'Đà Nẵng', country: 'Việt Nam', latitude: 16.0544, longitude: 108.2022 },
  { city: 'Hải Phòng', country: 'Việt Nam', latitude: 20.8449, longitude: 106.6881 },
  { city: 'Cần Thơ', country: 'Việt Nam', latitude: 10.0452, longitude: 105.7469 },
  { city: 'Tokyo', country: 'Nhật Bản', latitude: 35.6762, longitude: 139.6503 },
  { city: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198 },
  { city: 'Seoul', country: 'Hàn Quốc', latitude: 37.5665, longitude: 126.9780 },
  { city: 'London', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278 },
  { city: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060 },
];

/**
 * Reverse geocode coordinates to City Name using free client-side API
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=vi`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Geocode failed');
    const data = await res.json();
    return data.city || data.locality || data.principalSubdivision || 'Vị trí hiện tại';
  } catch {
    return 'Vị trí hiện tại';
  }
}

/**
 * Request real browser GPS coordinates
 */
export function getBrowserGeolocation(): Promise<UserLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const cityName = await reverseGeocode(lat, lng);
        const loc: UserLocation = {
          latitude: lat,
          longitude: lng,
          city: cityName,
          country: 'Việt Nam',
        };
        resolve(loc);
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 600000,
      }
    );
  });
}

/**
 * Read cached location from localStorage or default to Hanoi
 */
export function getStoredLocation(): UserLocation {
  try {
    const saved = localStorage.getItem('daylight-user-location');
    if (saved) return JSON.parse(saved);
  } catch {
    // Return default fallback if localStorage is inaccessible
  }
  return DEFAULT_LOCATION;
}

export function saveStoredLocation(loc: UserLocation) {
  try {
    localStorage.setItem('daylight-user-location', JSON.stringify(loc));
  } catch {
    // Ignore storage write failure
  }
}
