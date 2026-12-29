import type { CalcMethodId, NextPrayerInfo, PrayerName, PrayerTimesResult, QiblaInfo } from '../types';

export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export interface CalcMethodParams {
  id: CalcMethodId;
  nameAr: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutesAfterMaghrib?: number;
  asrFactor: 1 | 2; // 1 = Maliki/Shafi'i/Hanbali, 2 = Hanafi
}

export const CALC_METHODS: Record<CalcMethodId, CalcMethodParams> = {
  tunisia: {
    id: 'tunisia',
    nameAr: 'وزارة الشؤون الدينية (تونس — مالكي)',
    fajrAngle: 18,
    ishaAngle: 17,
    asrFactor: 1,
  },
  mwl: {
    id: 'mwl',
    nameAr: 'رابطة العالم الإسلامي',
    fajrAngle: 18,
    ishaAngle: 17,
    asrFactor: 1,
  },
  egypt: {
    id: 'egypt',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
    asrFactor: 1,
  },
  umm_al_qura: {
    id: 'umm_al_qura',
    nameAr: 'أم القرى (مكة المكرمة)',
    fajrAngle: 18.5,
    ishaMinutesAfterMaghrib: 90,
    asrFactor: 1,
  },
};

export const PRAYER_LABELS_AR: Record<PrayerName, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

function fixAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

function fixHour(hours: number): number {
  return ((hours % 24) + 24) % 24;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { declination: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * DEG_TO_RAD) + 0.020 * Math.sin(2 * g * DEG_TO_RAD));

  const e = 23.439 - 0.00000036 * D;
  const RA =
    Math.atan2(Math.cos(e * DEG_TO_RAD) * Math.sin(L * DEG_TO_RAD), Math.cos(L * DEG_TO_RAD)) *
    RAD_TO_DEG /
    15;
  const declination = Math.asin(Math.sin(e * DEG_TO_RAD) * Math.sin(L * DEG_TO_RAD)) * RAD_TO_DEG;
  const eqTime = q / 15 - fixHour(RA);

  return { declination, eqTime };
}

function hourAngleForElevation(lat: number, decl: number, elevationDeg: number): number {
  const cosH =
    (Math.sin(elevationDeg * DEG_TO_RAD) - Math.sin(lat * DEG_TO_RAD) * Math.sin(decl * DEG_TO_RAD)) /
    (Math.cos(lat * DEG_TO_RAD) * Math.cos(decl * DEG_TO_RAD));
  const clamped = Math.max(-1, Math.min(1, cosH));
  return Math.acos(clamped) * RAD_TO_DEG / 15;
}

function asrElevation(lat: number, decl: number, factor: 1 | 2): number {
  const shadow = factor + Math.tan(Math.abs(lat - decl) * DEG_TO_RAD);
  return Math.atan(1 / shadow) * RAD_TO_DEG;
}

/**
 * Calculates daily prayer times in local minutes from midnight using NOAA/Jean Meeus
 * solar equations. Defaults to Tunisia Ministry of Religious Affairs (Maliki).
 */
export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  timezoneOffsetHours: number,
  methodId: CalcMethodId = 'tunisia'
): PrayerTimesResult {
  const method = CALC_METHODS[methodId];
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { declination, eqTime } = sunPosition(jd + 0.5);

  const solarNoon = fixHour(12 + timezoneOffsetHours - lng / 15 - eqTime);
  const sunriseOffset = hourAngleForElevation(lat, declination, -0.833);
  const fajrOffset = hourAngleForElevation(lat, declination, -method.fajrAngle);
  const asrElev = asrElevation(lat, declination, method.asrFactor);
  const asrOffset = hourAngleForElevation(lat, declination, asrElev);

  const sunrise = solarNoon - sunriseOffset;
  const maghrib = solarNoon + sunriseOffset;
  const fajr = solarNoon - fajrOffset;
  const dhuhr = solarNoon + 2 / 60; // Slight Maliki safety margin past zenith
  const asr = solarNoon + asrOffset;
  const isha =
    method.ishaMinutesAfterMaghrib !== undefined
      ? maghrib + method.ishaMinutesAfterMaghrib / 60
      : solarNoon + hourAngleForElevation(lat, declination, -(method.ishaAngle ?? 17));

  const toMinutes = (hours: number) => Math.round(fixHour(hours) * 60) % 1440;

  return {
    fajr: toMinutes(fajr),
    sunrise: toMinutes(sunrise),
    dhuhr: toMinutes(dhuhr),
    asr: toMinutes(asr),
    maghrib: toMinutes(maghrib),
    isha: toMinutes(isha),
  };
}

export function formatMinutesToTime(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getNextPrayer(times: PrayerTimesResult, now: Date): NextPrayerInfo {
  const currentSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const order: PrayerName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

  for (const name of order) {
    const targetSeconds = times[name] * 60;
    if (targetSeconds > currentSeconds) {
      return {
        name,
        nameAr: PRAYER_LABELS_AR[name],
        timeMinutes: times[name],
        remainingSeconds: targetSeconds - currentSeconds,
        isTomorrow: false,
      };
    }
  }

  // Wrap to tomorrow's Fajr
  const tomorrowFajrSeconds = 24 * 3600 + times.fajr * 60;
  return {
    name: 'fajr',
    nameAr: PRAYER_LABELS_AR.fajr,
    timeMinutes: times.fajr,
    remainingSeconds: tomorrowFajrSeconds - currentSeconds,
    isTomorrow: true,
  };
}

export function getCardinalDirectionAr(deg: number): string {
  const normalized = fixAngle(deg);
  const dirs = [
    'الشمال',
    'الشمال الشرقي',
    'الشرق',
    'الجنوب الشرقي',
    'الجنوب',
    'الجنوب الغربي',
    'الغرب',
    'الشمال الغربي',
  ];
  const index = Math.round(normalized / 45) % 8;
  return dirs[index];
}

/**
 * Computes initial great-circle bearing from (lat, lng) to the Kaaba in degrees clockwise from North,
 * plus the Haversine distance in kilometers.
 */
export function calculateQibla(lat: number, lng: number): QiblaInfo {
  const phi1 = lat * DEG_TO_RAD;
  const phi2 = KAABA_LAT * DEG_TO_RAD;
  const deltaLng = (KAABA_LNG - lng) * DEG_TO_RAD;

  const y = Math.sin(deltaLng);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLng);
  const bearingDeg = fixAngle(Math.atan2(y, x) * RAD_TO_DEG);

  // Haversine distance
  const R = 6371;
  const dPhi = (KAABA_LAT - lat) * DEG_TO_RAD;
  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c);

  return {
    bearingDeg: Number(bearingDeg.toFixed(1)),
    distanceKm,
    cardinalAr: getCardinalDirectionAr(bearingDeg),
  };
}

export function formatHijriDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-TN-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    try {
      return new Intl.DateTimeFormat('ar-u-ca-islamic', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return 'التاريخ الهجري';
    }
  }
}

export function formatGregorianDateAr(date: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-TN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString('ar');
  }
}

export function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getHijriDayNumber(date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
    }).formatToParts(date);
    const dayPart = parts.find((p) => p.type === 'day');
    return dayPart ? parseInt(dayPart.value, 10) : 0;
  } catch {
    return 0;
  }
}

export function isWhiteDay(date: Date): boolean {
  const hijriDay = getHijriDayNumber(date);
  return hijriDay === 13 || hijriDay === 14 || hijriDay === 15;
}

export function isMondayOrThursday(date: Date): boolean {
  const dow = date.getDay();
  return dow === 1 || dow === 4;
}

export function calculateStreak(completedDates: string[], todayKey: string): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  const cursor = new Date(`${todayKey}T12:00:00`);
  if (!set.has(todayKey)) {
    // Allow streak to stay alive if yesterday was completed
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(getDateKey(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(getDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
