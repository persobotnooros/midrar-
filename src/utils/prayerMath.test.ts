import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePrayerTimes,
  calculateQibla,
  calculateStreak,
  formatCountdown,
  formatMinutesToTime,
  getNextPrayer,
} from './prayerMath';

test('Qibla bearing for Tunis is approximately ESE (112.7°)', () => {
  const qibla = calculateQibla(36.8065, 10.1815);
  assert.ok(qibla.bearingDeg >= 111 && qibla.bearingDeg <= 114, `Unexpected bearing: ${qibla.bearingDeg}`);
  assert.ok(qibla.distanceKm >= 3250 && qibla.distanceKm <= 3400, `Unexpected distance: ${qibla.distanceKm}`);
  assert.equal(qibla.cardinalAr, 'الجنوب الشرقي');
});

test('Qibla bearing for London is approximately SE (118.9°)', () => {
  const qibla = calculateQibla(51.5074, -0.1278);
  assert.ok(qibla.bearingDeg >= 117 && qibla.bearingDeg <= 121, `Unexpected bearing: ${qibla.bearingDeg}`);
});

test('Qibla distance at Kaaba itself is near zero', () => {
  const qibla = calculateQibla(21.422487, 39.826206);
  assert.equal(qibla.distanceKm, 0);
});

test('Daily prayer times are strictly ordered for Tunis in winter and summer', () => {
  const winter = calculatePrayerTimes(new Date(2026, 11, 29), 36.8065, 10.1815, 1, 'tunisia');
  assert.ok(winter.fajr < winter.sunrise, 'fajr < sunrise');
  assert.ok(winter.sunrise < winter.dhuhr, 'sunrise < dhuhr');
  assert.ok(winter.dhuhr < winter.asr, 'dhuhr < asr');
  assert.ok(winter.asr < winter.maghrib, 'asr < maghrib');
  assert.ok(winter.maghrib < winter.isha, 'maghrib < isha');

  const summer = calculatePrayerTimes(new Date(2026, 5, 21), 36.8065, 10.1815, 1, 'tunisia');
  assert.ok(summer.fajr < summer.sunrise);
  assert.ok(summer.sunrise < summer.dhuhr);
  assert.ok(summer.dhuhr < summer.asr);
  assert.ok(summer.asr < summer.maghrib);
  assert.ok(summer.maghrib < summer.isha);
  assert.ok(summer.maghrib > winter.maghrib, 'summer maghrib should be later than winter maghrib');
});

test('formatMinutesToTime and formatCountdown format zero-padded strings', () => {
  assert.equal(formatMinutesToTime(335), '05:35');
  assert.equal(formatMinutesToTime(1440), '00:00');
  assert.equal(formatCountdown(3665), '01:01:05');
  assert.equal(formatCountdown(-10), '00:00:00');
});

test('getNextPrayer finds next prayer and wraps past Isha to tomorrow Fajr', () => {
  const times = { fajr: 360, sunrise: 440, dhuhr: 745, asr: 910, maghrib: 1040, isha: 1125 };
  const midday = new Date(2026, 11, 29, 13, 0, 0);
  const nextMid = getNextPrayer(times, midday);
  assert.equal(nextMid.name, 'asr');
  assert.equal(nextMid.isTomorrow, false);
  assert.equal(nextMid.remainingSeconds, (910 - 780) * 60);

  const lateNight = new Date(2026, 11, 29, 23, 0, 0);
  const nextLate = getNextPrayer(times, lateNight);
  assert.equal(nextLate.name, 'fajr');
  assert.equal(nextLate.isTomorrow, true);
  assert.equal(nextLate.remainingSeconds, 7 * 3600);
});

test('calculateStreak counts consecutive days ending today or yesterday', () => {
  assert.equal(calculateStreak(['2026-12-27', '2026-12-28', '2026-12-29'], '2026-12-29'), 3);
  assert.equal(calculateStreak(['2026-12-27', '2026-12-28'], '2026-12-29'), 2);
  assert.equal(calculateStreak(['2026-12-25', '2026-12-26'], '2026-12-29'), 0);
  assert.equal(calculateStreak([], '2026-12-29'), 0);
});
