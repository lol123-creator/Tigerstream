import { renderTitleOg, OG_SIZE } from '@/lib/og';
import { getMovieById } from '@/lib/tmdb/service';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'TigerStream';
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const movie = await getMovieById(Number(id));

  if (!movie) {
    return renderTitleOg({ title: 'TigerStream', kind: 'Movie' });
  }

  void OG_SIZE;
  return renderTitleOg({
    title: movie.title,
    kind: 'Movie',
    year: movie.release_date?.slice(0, 4),
    rating: movie.vote_average,
    genre: movie.genres?.[0],
    overview: movie.overview,
    backdrop: movie.backdrop_path,
    poster: movie.poster_path,
  });
}
