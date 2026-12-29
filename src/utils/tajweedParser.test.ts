import assert from 'node:assert/strict';
import test from 'node:test';
import { buildQalunAudioUrl, formatAudioTime } from '../data/reciters';
import {
  alignTafsirToAyahs,
  getTajweedStyleMeta,
  parseTajweedText,
  stripHtmlToText,
} from './tajweedParser';

test('parseTajweedText parses real quran-tajweed bracket tokens cleanly', () => {
  const input = 'إِ[g[نّ][o[َآ] أَعْطَيْنَ[n[ـٰ]كَ [h:14659[ٱ]لْكَوْثَرَ';
  const segments = parseTajweedText(input);
  assert.deepEqual(segments, [
    { text: 'إِ', ruleCode: null },
    { text: 'نّ', ruleCode: 'g' },
    { text: 'َآ', ruleCode: 'o' },
    { text: ' أَعْطَيْنَ', ruleCode: null },
    { text: 'ـٰ', ruleCode: 'n' },
    { text: 'كَ ', ruleCode: null },
    { text: 'ٱ', ruleCode: 'h' },
    { text: 'لْكَوْثَرَ', ruleCode: null },
  ]);
  const joined = segments.map((s) => s.text).join('');
  assert.equal(joined.includes('['), false);
  assert.equal(joined.includes(']'), false);
});

test('parseTajweedText handles plain unannotated Arabic text and double brackets', () => {
  assert.deepEqual(parseTajweedText('الْحَمْدُ لِلَّهِ'), [
    { text: 'الْحَمْدُ لِلَّهِ', ruleCode: null },
  ]);
  assert.deepEqual(parseTajweedText('أَحَ[q[د]]ٌ'), [
    { text: 'أَحَ', ruleCode: null },
    { text: 'د', ruleCode: 'q' },
    { text: 'ٌ', ruleCode: null },
  ]);
  assert.deepEqual(parseTajweedText(''), []);
});

test('getTajweedStyleMeta resolves all standard codes and returns null for unknown', () => {
  for (const code of ['a', 'c', 'd', 'f', 'g', 'h', 'i', 'l', 'm', 'n', 'o', 'p', 'q', 's', 'u', 'w']) {
    const meta = getTajweedStyleMeta(code);
    assert.ok(meta, `Expected style metadata for code ${code}`);
    assert.ok(meta.labelAr.length > 0);
    assert.ok(meta.className.length > 0);
  }
  assert.equal(getTajweedStyleMeta('zzz'), null);
});

test('stripHtmlToText removes HTML tags and decodes entities safely', () => {
  const html =
    '<span class="arabic qpc-hafs brown">{ بِسْمِ اللَّهِ }</span> أي: أبتدئ&nbsp;بكل اسم&amp;صفة.<br/>سطر جديد';
  assert.equal(stripHtmlToText(html), '{ بِسْمِ اللَّهِ } أي: أبتدئ بكل اسم&صفة.\nسطر جديد');
});

test('alignTafsirToAyahs aligns Qalun Al-Fatihah 7-ayah layout with API numbering', () => {
  const qalunFatihah = [
    { numberInSurah: 1, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
    { numberInSurah: 2, text: 'الرَّحْمَنِ الرَّحِيمِ' },
    { numberInSurah: 3, text: 'مَلِكِ يَوْمِ الدِّينِ' },
    { numberInSurah: 4, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
    { numberInSurah: 5, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
    { numberInSurah: 6, text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ' },
    { numberInSurah: 7, text: 'غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ' },
  ];
  const apiTafsir: Record<number, string> = {
    1: 'تفسير البسملة',
    2: 'تفسير الحمد',
    3: 'تفسير الرحمن',
    4: 'تفسير مالك',
    5: 'تفسير إياك',
    6: 'تفسير اهدنا',
    7: 'تفسير صراط الذين أنعمت عليهم غير المغضوب عليهم',
  };
  const aligned = alignTafsirToAyahs(1, qalunFatihah, apiTafsir, true);
  assert.equal(aligned[0].tafsir, 'تفسير الحمد');
  assert.equal(aligned[2].tafsir, 'تفسير مالك');
  assert.equal(aligned[4].tafsir, 'تفسير اهدنا');
  assert.equal(aligned[5].tafsir, 'مشمولة في تفسير الآية (7) أدناه لاقتران الآيتين في أكثر التفاسير.');
  assert.equal(aligned[6].tafsir, apiTafsir[7]);
});

test('buildQalunAudioUrl and formatAudioTime format URLs and durations properly', () => {
  assert.equal(
    buildQalunAudioUrl('https://cdn.mp3quran.net/audio/mahmoud-husary/r5/', 1),
    'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/001.mp3'
  );
  assert.equal(
    buildQalunAudioUrl('https://cdn.mp3quran.net/audio/ali-hudhaifi/r2', 114),
    'https://cdn.mp3quran.net/audio/ali-hudhaifi/r2/114.mp3'
  );
  assert.equal(formatAudioTime(0), '00:00');
  assert.equal(formatAudioTime(75), '01:15');
  assert.equal(formatAudioTime(3723), '1:02:03');
  assert.equal(formatAudioTime(Number.NaN), '00:00');
});
