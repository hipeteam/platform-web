import { SolarTimes, MoonInfo } from '../types/daylight.types';

/**
 * Standard NOAA Solar Calculation approximation with Equation of Time (EoT)
 */
export function calculateSolarTimes(
  date: Date = new Date(),
  lat: number = 21.0285, // Default Hanoi: 21.0285° N
  lng: number = 105.8542 // 105.8542° E
): SolarTimes {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );

  // Fractional year in radians
  const B = ((360 / 365) * (dayOfYear - 81) * Math.PI) / 180;

  // Equation of Time (EoT) in minutes
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  // Solar declination approximation (degrees)
  const declination = 23.45 * Math.sin(B);

  // Hour angle calculation for sunrise/sunset (solar zenith 90.833° for atmospheric refraction)
  const latRad = (lat * Math.PI) / 180;
  const decRad = (declination * Math.PI) / 180;
  const cosH =
    (Math.sin((-0.8333 * Math.PI) / 180) - Math.sin(latRad) * Math.sin(decRad)) /
    (Math.cos(latRad) * Math.cos(decRad));

  const H = Math.acos(Math.max(-1, Math.min(1, cosH))) * (180 / Math.PI);

  // Local Solar Noon in minutes from midnight (local time)
  // UTC solar noon is 720 min - eot - 4 * lng.
  // Converting UTC minutes to local time: add local offset (-date.getTimezoneOffset())
  const solarNoonMinutes = 720 - 4 * lng - eot - date.getTimezoneOffset();
  const sunriseMinutes = solarNoonMinutes - H * 4;
  const sunsetMinutes = solarNoonMinutes + H * 4;

  const sunrise = new Date(date);
  sunrise.setHours(Math.floor(sunriseMinutes / 60), Math.floor(sunriseMinutes % 60), 0, 0);

  const sunset = new Date(date);
  sunset.setHours(Math.floor(sunsetMinutes / 60), Math.floor(sunsetMinutes % 60), 0, 0);

  const solarNoon = new Date(date);
  solarNoon.setHours(Math.floor(solarNoonMinutes / 60), Math.floor(solarNoonMinutes % 60), 0, 0);

  const goldenHour = new Date(sunset.getTime() - 45 * 60 * 1000);

  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const isDaylight = currentMinutes >= sunriseMinutes && currentMinutes <= sunsetMinutes;

  let dayProgress = 0;
  if (isDaylight && sunsetMinutes > sunriseMinutes) {
    dayProgress = Math.max(0, Math.min(1, (currentMinutes - sunriseMinutes) / (sunsetMinutes - sunriseMinutes)));
  } else if (currentMinutes > sunsetMinutes) {
    dayProgress = 1;
  }

  const remainingDaylightMinutes = isDaylight ? Math.max(0, Math.round(sunsetMinutes - currentMinutes)) : 0;

  // Approximate Sun elevation angle (-90 to +90)
  const hourFraction = (currentMinutes - sunriseMinutes) / (sunsetMinutes - sunriseMinutes);
  const sunElevationAngle = isDaylight ? Math.sin(hourFraction * Math.PI) * (90 - Math.abs(lat - declination)) : -15;

  return {
    sunrise,
    sunset,
    solarNoon,
    goldenHour,
    dayProgress,
    isDaylight,
    remainingDaylightMinutes,
    sunElevationAngle,
  };
}

/**
 * Approximate Moon Phase based on Conway's Synodic Cycle algorithm
 */
export function calculateMoonPhase(date: Date = new Date()): MoonInfo {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  let c = 0;
  let e = 0;
  let jd = 0;
  let b = 0;

  if (month < 3) {
    c = year - 1;
    e = month + 12;
  } else {
    c = year;
    e = month;
  }

  b = Math.floor(c / 400) - Math.floor(c / 100) + Math.floor(c / 4);
  jd = 365.25 * c + 30.6 * (e + 1) + day - 694039.09;
  const phaseDays = (jd / 29.53058867) - Math.floor(jd / 29.53058867);
  const age = phaseDays * 29.53;

  // Illumination calculation (0 - 100%)
  const illumination = Math.round((1 - Math.cos((age / 29.53) * 2 * Math.PI)) * 50);

  if (age < 1.84566) {
    return { phaseName: { vi: 'Trăng Mới (Sóc)', en: 'New Moon' }, illumination, phaseIcon: '🌑' };
  } else if (age < 5.53699) {
    return { phaseName: { vi: 'Trăng Lưỡi Liềm Đầu Tháng', en: 'Waxing Crescent' }, illumination, phaseIcon: '🌒' };
  } else if (age < 9.22831) {
    return { phaseName: { vi: 'Trăng Bán Nguyệt Đầu Tháng', en: 'First Quarter' }, illumination, phaseIcon: '🌓' };
  } else if (age < 12.91963) {
    return { phaseName: { vi: 'Trăng Tròn Dần', en: 'Waxing Gibbous' }, illumination, phaseIcon: '🌔' };
  } else if (age < 16.61096) {
    return { phaseName: { vi: 'Trăng Tròn (Vọng)', en: 'Full Moon' }, illumination, phaseIcon: '🌕' };
  } else if (age < 20.30228) {
    return { phaseName: { vi: 'Trăng Khuyết Dần', en: 'Waning Gibbous' }, illumination, phaseIcon: '🌖' };
  } else if (age < 23.99361) {
    return { phaseName: { vi: 'Trăng Bán Nguyệt Cuối Tháng', en: 'Last Quarter' }, illumination, phaseIcon: '🌗' };
  } else if (age < 27.68493) {
    return { phaseName: { vi: 'Trăng Lưỡi Liềm Cuối Tháng', en: 'Waning Crescent' }, illumination, phaseIcon: '🌘' };
  } else {
    return { phaseName: { vi: 'Trăng Mới (Sóc)', en: 'New Moon' }, illumination, phaseIcon: '🌑' };
  }
}
