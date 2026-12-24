import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSurahAudioUrl,
  filterReciters,
  normalizeReciterQuery,
  parseReciterResponse,
} from '../src/engine/reciters.ts';

const response = {
  reads: [
    {
      id: 13,
      name: 'الزين محمد أحمد',
      letter: 'ا',
      moshaf: [
        {
          id: 13,
          moshaf_type: 11,
          name: 'حفص عن عاصم - مرتل',
          Server: 'https://server9.mp3quran.net/alzain/',
          suras: '1,2,3',
        },
      ],
    },
    {
      id: 123,
      name: 'مشاري العفاسي',
      letter: 'م',
      moshaf: [
        {
          id: 999,
          moshaf_type: 5,
          name: 'دوري',
          Server: 'https://server8.mp3quran.net/afs',
          suras: '1,2',
        },
        {
          id: 123,
          moshaf_type: 11,
          name: 'حفص عن عاصم - مرتل',
          Server: 'https://server8.mp3quran.net/afs',
          suras: '1,2,3,114',
        },
      ],
    },
    {
      id: 1,
      name: 'invalid',
      moshaf: [{ Server: 'http://insecure.example', suras: '1' }],
    },
  ],
};

test('parses mp3quran reciters and selects Hafs murattal without persistence', () => {
  const reciters = parseReciterResponse(response);
  assert.equal(reciters.length, 2);
  const alafasy = reciters.find((item) => item.id === 123);
  assert.equal(alafasy?.moshafId, 123);
  assert.deepEqual(alafasy?.suras, [1, 2, 3, 114]);
});

test('finds Al-Zain for normalized Arabic and Latin search', () => {
  const reciters = parseReciterResponse(response);
  assert.deepEqual(filterReciters(reciters, 'الزين').map((item) => item.id), [13]);
  assert.deepEqual(filterReciters(reciters, 'Al-Zain').map((item) => item.id), [13]);
  assert.equal(normalizeReciterQuery('الزَّيْن'), 'الزين');
});

test('builds padded full-Surah URLs with an optional fresh-request query', () => {
  const reciters = parseReciterResponse(response);
  const alZain = reciters.find((item) => item.id === 13);
  assert.ok(alZain);
  assert.equal(buildSurahAudioUrl(alZain, 1), 'https://server9.mp3quran.net/alzain/001.mp3');
  assert.equal(
    buildSurahAudioUrl(alZain, 1, 'stream-1'),
    'https://server9.mp3quran.net/alzain/001.mp3?athar=stream-1',
  );
  assert.equal(buildSurahAudioUrl(alZain, 4), '');
});
