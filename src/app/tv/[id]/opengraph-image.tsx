import { renderTitleOg, OG_SIZE } from '@/lib/og';
import { getTvShowById } from '@/lib/tmdb/service';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'TigerStream';
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const show = await getTvShowById(Number(id));

  if (!show) {
    return renderTitleOg({ title: 'TigerStream', kind: 'TV series' });
  }

  void OG_SIZE;
  return renderTitleOg({
    title: show.title,
    kind: 'TV series',
    year: show.first_air_date?.slice(0, 4),
    rating: show.vote_average,
    genre: show.genres?.[0],
    overview: show.overview,
    backdrop: show.backdrop_path,
    poster: show.poster_path,
  });
}
