/** A shelf that changes with the time of year, so the home page never feels stale. */
export interface SeasonalShelf {
  title: string;
  /** TMDB with_genres; "|" means any of these. */
  genres: string;
}

export function seasonalShelf(date: Date = new Date()): SeasonalShelf | null {
  const m = date.getMonth() + 1;
  switch (m) {
    case 10:
      return { title: 'Halloween nights', genres: '27|53' };
    case 11:
      return { title: 'Cosy season', genres: '18|10749|35' };
    case 12:
      return { title: 'Holiday favourites', genres: '10751|35|16' };
    case 1:
      return { title: 'Fresh start: true stories', genres: '99|36' };
    case 2:
      return { title: 'Date night', genres: '10749' };
    case 6:
    case 7:
    case 8:
      return { title: 'Summer blockbusters', genres: '28|12' };
    default:
      return null;
  }
}
