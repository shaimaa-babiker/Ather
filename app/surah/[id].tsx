import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * `/surah/<n>` opens the Quran.ws engine reader (printed muṣḥaf pages).
 *
 * The text reader was removed; the engine is the only Quran reader. This route remains as a
 * redirect so every existing `/surah/<n>` link (index, player, favourites, resume) keeps working.
 */
export default function Reader() {
  const par = useLocalSearchParams<any>();
  const n = Math.max(1, Math.min(114, parseInt(String(par.id), 10) || 1));
  const pageQuery = par.page ?? par.p;
  const ayahQuery = par.ayah;
  const q: string[] = [];
  if (pageQuery != null) q.push(`page=${pageQuery}`);
  if (ayahQuery != null) q.push(`ayah=${ayahQuery}`);
  const search = q.length ? `?${q.join('&')}` : '';
  return <Redirect href={`/engine/${n}${search}`} />;
}