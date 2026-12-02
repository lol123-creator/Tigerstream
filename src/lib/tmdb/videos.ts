import type { TmdbVideo } from '@/lib/tmdb/types';
import type { TrailerVideo } from '@/types/media';

/**
 * TMDB returns a title's videos in no particular order, and the old code
 * just took the first "Trailer or Teaser" it found - which was often a
 * teaser, a foreign-language cut or a low-res upload even when a proper
 * official trailer existed. This scores every YouTube video instead and
 * returns them best-first.
 */
const TYPE_SCORE: Record<string, number> = {
  Trailer: 100,
  Teaser: 60,
  Clip: 30,
  Featurette: 20,
  'Behind the Scenes': 15,
};

const BAD_NAME = /(reaction|review|explained|fan[- ]?made|fan trailer|ending|recap|parody|concept)/i;

function score(v: TmdbVideo): number {
  let s = TYPE_SCORE[v.type] ?? 0;
  if (s === 0) return -1;
  if (v.official) s += 40;
  const name = v.name ?? '';
  if (/official trailer/i.test(name)) s += 25;
  else if (/final trailer/i.test(name)) s += 15;
  else if (/main trailer|trailer/i.test(name)) s += 8;
  if (BAD_NAME.test(name)) s -= 80;
  if (v.iso_639_1 === 'en') s += 15;
  else if (v.iso_639_1 && v.iso_639_1 !== 'en') s -= 10;
  if ((v.size ?? 0) >= 1080) s += 10;
  else if ((v.size ?? 0) >= 720) s += 5;
  return s;
}

export function rankVideos(results: TmdbVideo[] | undefined, limit = 8): TrailerVideo[] {
  const seen = new Set<string>();
  return (results ?? [])
    .filter((v) => v.site === 'YouTube' && v.key && !seen.has(v.key) && (seen.add(v.key), true))
    .map((v) => ({ v, s: score(v) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s || (b.v.published_at ?? '').localeCompare(a.v.published_at ?? ''))
    .slice(0, limit)
    .map(({ v }) => ({
      key: v.key,
      name: v.name,
      type: v.type,
      official: Boolean(v.official),
    }));
}
