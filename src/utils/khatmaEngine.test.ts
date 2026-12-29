import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_MUSHAF_PAGES,
  computeKhatmaStats,
  createNewKhatma,
  getJuzForPage,
  getPagesInJuz,
  markPageRangeRead,
  updateKhatmaPageProgress,
} from './khatmaEngine';

test('getJuzForPage and getPagesInJuz cover all 604 Mushaf pages accurately', () => {
  assert.equal(getJuzForPage(1), 1);
  assert.equal(getJuzForPage(21), 1);
  assert.equal(getJuzForPage(22), 2);
  assert.equal(getJuzForPage(582), 30);
  assert.equal(getJuzForPage(604), 30);

  const totalCount = Array.from({ length: 30 }, (_, idx) => getPagesInJuz(idx + 1).length).reduce((a, b) => a + b, 0);
  assert.equal(totalCount, TOTAL_MUSHAF_PAGES);
});

test('Random non-consecutive page tracking never double-counts duplicate pages', () => {
  let khatma = createNewKhatma('ختمة اختبار', 30, '2026-12-25');
  khatma = updateKhatmaPageProgress(khatma, { pageNumber: 1, status: 'read', surahNumber: 1, dateKey: '2026-12-25' });
  khatma = updateKhatmaPageProgress(khatma, { pageNumber: 20, status: 'read', surahNumber: 2, dateKey: '2026-12-26' });
  khatma = updateKhatmaPageProgress(khatma, { pageNumber: 5, status: 'read', surahNumber: 2, dateKey: '2026-12-27' });
  khatma = updateKhatmaPageProgress(khatma, { pageNumber: 100, status: 'read', surahNumber: 4, dateKey: '2026-12-28' });
  // Re-reading page 20 must NOT increment total count
  khatma = updateKhatmaPageProgress(khatma, { pageNumber: 20, status: 'read', surahNumber: 2, dateKey: '2026-12-29' });

  const stats = computeKhatmaStats(khatma, [], new Date(2026, 11, 29));
  assert.equal(stats.readPages, 4);
  assert.equal(stats.remainingPages, 600);
  assert.equal(stats.surahsVisited, 3);
});

test('Partial-page verse tracking counts separately from fully read pages', () => {
  let khatma = createNewKhatma('ختمة جزئية', 60, '2026-12-29');
  khatma = updateKhatmaPageProgress(khatma, {
    pageNumber: 10,
    status: 'partial',
    surahNumber: 2,
    startAyah: 62,
    endAyah: 66,
    versesReadCount: 5,
    dateKey: '2026-12-29',
  });

  const stats = computeKhatmaStats(khatma, [], new Date(2026, 11, 29));
  assert.equal(stats.readPages, 0);
  assert.equal(stats.partialPages, 1);
  assert.equal(stats.remainingPages, 604);
  assert.equal(stats.totalVersesLogged, 5);
});

test('markPageRangeRead tracks newly read pages without duplicating already completed pages', () => {
  let khatma = createNewKhatma('ختمة نطاق', 30, '2026-12-29');
  khatma = updateKhatmaPageProgress(khatma, { pageNumber: 2, status: 'read', surahNumber: 2, dateKey: '2026-12-29' });
  const { updated, newlyReadPages } = markPageRangeRead(khatma, 1, 5, 2, '2026-12-29');
  assert.deepEqual(newlyReadPages, [1, 3, 4, 5]);
  const stats = computeKhatmaStats(updated, [], new Date(2026, 11, 29));
  assert.equal(stats.readPages, 5);
});

test('Multiple khatmas keep independent progress and completion estimates', () => {
  let k1 = createNewKhatma('ختمة رمضان', 30, '2026-12-20');
  let k2 = createNewKhatma('ختمة التدبر', 90, '2026-12-20');

  for (let p = 1; p <= 20; p += 1) {
    k1 = updateKhatmaPageProgress(k1, { pageNumber: p, status: 'read', dateKey: '2026-12-28' });
  }
  k2 = updateKhatmaPageProgress(k2, { pageNumber: 604, status: 'read', dateKey: '2026-12-28' });

  const s1 = computeKhatmaStats(k1, [], new Date(2026, 11, 29));
  const s2 = computeKhatmaStats(k2, [], new Date(2026, 11, 29));
  assert.equal(s1.readPages, 20);
  assert.equal(s2.readPages, 1);
  assert.ok(s1.estimatedDaysRemaining !== null && s1.estimatedDaysRemaining > 0);
  assert.ok(s1.estimatedCompletionDate !== null);
});

test('Completing all 604 pages sets completedDateKey and remainingPages = 0', () => {
  let khatma = createNewKhatma('ختمة كاملة', 30, '2026-12-01');
  const { updated } = markPageRangeRead(khatma, 1, 604, 1, '2026-12-29');
  assert.equal(updated.completedDateKey, '2026-12-29');
  const stats = computeKhatmaStats(updated, [], new Date(2026, 11, 29));
  assert.equal(stats.readPages, 604);
  assert.equal(stats.remainingPages, 0);
  assert.equal(stats.percentComplete, 100);
});
