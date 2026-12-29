import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyDayForFasting,
  countShawwalProgress,
  formatRemainingDaysAr,
  getHijriDateParts,
  getProhibitedFastingInfo,
  getUpcomingFastingOccasions,
  isDawudFastingDay,
} from './fastingEngine';
import type { FastingScheduleSettings } from '../types';

const baseSettings: FastingScheduleSettings = {
  hijriOffsetDays: 0,
  dawudActive: false,
  dawudStartDateKey: '2026-12-29',
  dawudOverrides: {},
  ashuraPairing: '9_10',
  annualGoalDays: 36,
  notifications: {
    enabled: false,
    threeDaysBefore: true,
    oneDayBefore: true,
    eveningBefore: true,
    preFajr: true,
    onFastingDay: true,
    preFajrMinutesBefore: 45,
  },
};

test('Hijri conversion respects manual moon-sighting offset adjustments', () => {
  const sample = new Date(2026, 11, 29);
  const h0 = getHijriDateParts(sample, 0);
  const hPlus = getHijriDateParts(sample, 1);
  const hMinus = getHijriDateParts(sample, -1);

  assert.ok(h0.year >= 1447 && h0.year <= 1449);
  assert.notEqual(h0.day, hPlus.day);
  assert.notEqual(h0.day, hMinus.day);
});

test('Prohibited fasting days detect Eid al-Fitr, Eid al-Adha, and Tashreeq days', () => {
  assert.equal(getProhibitedFastingInfo({ year: 1448, month: 10, day: 1, monthNameAr: 'شوال' })?.id, 'eid_fitr');
  assert.equal(getProhibitedFastingInfo({ year: 1448, month: 12, day: 10, monthNameAr: 'ذو الحجة' })?.id, 'eid_adha');
  assert.equal(getProhibitedFastingInfo({ year: 1448, month: 12, day: 11, monthNameAr: 'ذو الحجة' })?.id, 'tashreeq');
  assert.equal(getProhibitedFastingInfo({ year: 1448, month: 12, day: 12, monthNameAr: 'ذو الحجة' })?.id, 'tashreeq');
  assert.equal(getProhibitedFastingInfo({ year: 1448, month: 12, day: 13, monthNameAr: 'ذو الحجة' })?.id, 'tashreeq');
  assert.equal(getProhibitedFastingInfo({ year: 1448, month: 12, day: 9, monthNameAr: 'ذو الحجة' }), null);
});

test('Dawud alternating fasting sequence stays intact and respects manual overrides', () => {
  const dawudSettings: FastingScheduleSettings = {
    ...baseSettings,
    dawudActive: true,
    dawudStartDateKey: '2026-12-29',
    dawudOverrides: { '2026-12-31': false }, // Manually skip one day
  };

  assert.equal(isDawudFastingDay(new Date(2026, 11, 29), dawudSettings), true);
  assert.equal(isDawudFastingDay(new Date(2026, 11, 30), dawudSettings), false);
  assert.equal(isDawudFastingDay(new Date(2026, 11, 31), dawudSettings), false); // overridden
  assert.equal(isDawudFastingDay(new Date(2027, 0, 1), dawudSettings), false);
  assert.equal(isDawudFastingDay(new Date(2027, 0, 2), dawudSettings), true); // sequence unbroken
});

test('classifyDayForFasting identifies Monday/Thursday and leap year dates cleanly', () => {
  // 2028 is a leap year; Feb 29, 2028 is a Tuesday
  const leapTue = classifyDayForFasting(new Date(2028, 1, 29), baseSettings);
  assert.ok(leapTue.hijri.day >= 1 && leapTue.hijri.day <= 30);

  // Dec 28, 2026 is a Monday
  const monday = classifyDayForFasting(new Date(2026, 11, 28), baseSettings);
  assert.ok(monday.categories.includes('mon_thu'));

  // Dec 31, 2026 is a Thursday
  const thursday = classifyDayForFasting(new Date(2026, 11, 31), baseSettings);
  assert.ok(thursday.categories.includes('mon_thu'));
});

test('getUpcomingFastingOccasions dynamically returns core occasions sorted by date', () => {
  const upcoming = getUpcomingFastingOccasions(new Date(2026, 11, 29, 10, 0, 0), baseSettings);
  const ids = new Set(upcoming.map((u) => u.id));
  assert.ok(ids.has('next_monday'));
  assert.ok(ids.has('next_thursday'));
  assert.ok(ids.has('white_days'));
  assert.ok(ids.has('arafah'));
  assert.ok(ids.has('ashura'));

  for (let i = 1; i < upcoming.length; i += 1) {
    assert.ok(upcoming[i].daysRemaining >= upcoming[i - 1].daysRemaining);
  }
});

test('countShawwalProgress computes completed and remaining days accurately', () => {
  // Find a date inside Shawwal
  let shawwalStart = new Date(2026, 2, 1);
  for (let i = 0; i < 40; i += 1) {
    const h = getHijriDateParts(shawwalStart, 0);
    if (h.month === 10 && h.day === 2) break;
    shawwalStart = new Date(shawwalStart.getFullYear(), shawwalStart.getMonth(), shawwalStart.getDate() + 1);
  }
  const day2Key = `${shawwalStart.getFullYear()}-${String(shawwalStart.getMonth() + 1).padStart(2, '0')}-${String(shawwalStart.getDate()).padStart(2, '0')}`;
  const res = countShawwalProgress(
    { [day2Key]: { dateKey: day2Key, completed: true, reason: 'shawwal' } },
    shawwalStart,
    0
  );
  assert.equal(res.isInShawwal, true);
  assert.equal(res.completed, 1);
  assert.equal(res.remaining, 5);
});

test('formatRemainingDaysAr handles Arabic singular/dual/plural phrasing', () => {
  assert.equal(formatRemainingDaysAr(0), 'اليوم');
  assert.equal(formatRemainingDaysAr(1), 'غداً (يوم واحد)');
  assert.equal(formatRemainingDaysAr(2), 'بعد يومين');
  assert.equal(formatRemainingDaysAr(5), 'بعد 5 أيام');
  assert.equal(formatRemainingDaysAr(14), 'بعد 14 يوماً');
});
