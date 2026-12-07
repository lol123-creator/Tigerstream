/** Pure helpers for the daily poster puzzle (kept free of React so they can be tested). */

const EPOCH_DAY = Math.floor(Date.UTC(2026, 11, 1) / 86_400_000); // puzzle #1 = 1 Dec 2026

/** Whole days since the Unix epoch, using the player's local calendar date. */
export function localDayNumber(d: Date = new Date()): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

export function puzzleNumber(day: number): number {
  return Math.max(1, day - EPOCH_DAY + 1);
}

export const MAX_GUESSES = 6;
/** Blur (px) after 0..5 wrong guesses; the 6th wrong guess ends the game. */
export const BLUR_STEPS = [28, 20, 13, 8, 4, 1.5];

export interface GameStats {
  lastWonDay: number | null;
  streak: number;
  best: number;
  played: number;
  wins: number;
}

export const EMPTY_STATS: GameStats = { lastWonDay: null, streak: 0, best: 0, played: 0, wins: 0 };

/** Update streaks after a finished game on `day`. */
export function recordResult(prev: GameStats, day: number, won: boolean): GameStats {
  const next = { ...prev, played: prev.played + 1 };
  if (won) {
    next.wins = prev.wins + 1;
    next.streak = prev.lastWonDay === day - 1 ? prev.streak + 1 : 1;
    next.best = Math.max(prev.best, next.streak);
    next.lastWonDay = day;
  } else {
    next.streak = 0;
  }
  return next;
}

/** Replace every word of the title inside a sentence with blocks. */
export function maskTitle(text: string, title: string): string {
  let out = text;
  for (const word of title.split(/\s+/).filter((w) => w.length > 2)) {
    const safe = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(safe, 'gi'), '▮'.repeat(Math.min(word.length, 8)));
  }
  return out;
}

/** "_ _ _  _ _ _ _" style pattern with the first letter revealed. */
export function titlePattern(title: string): string {
  return title
    .split(' ')
    .map((w) => w.split('').map((ch, i) => (i === 0 ? ch : /[A-Za-z0-9]/.test(ch) ? '_' : ch)).join(' '))
    .join('   ');
}

export function shareText(puzzle: number, results: ('wrong' | 'skip' | 'right')[], won: boolean, url: string): string {
  const grid = Array.from({ length: MAX_GUESSES }, (_, i) => {
    const r = results[i];
    return r === 'right' ? '🟩' : r === 'wrong' ? '🟥' : r === 'skip' ? '🟨' : '⬛';
  }).join('');
  const score = won ? `${results.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
  return `TigerStream Poster Puzzle #${puzzle} 🎬 ${score}\n${grid}\n${url}`;
}
