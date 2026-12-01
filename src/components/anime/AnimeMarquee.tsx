const WORDS = [
  '少年', 'SHONEN', '異世界', 'ISEKAI', '日常', 'SLICE OF LIFE',
  '機械', 'MECHA', '闇', 'MYSTERY', '青春', 'ROMANCE',
];

function Half() {
  return (
    <div className="flex shrink-0 items-center gap-8 pr-8">
      {WORDS.map((w) => (
        <span key={w} className="flex shrink-0 items-center gap-8">
          <span className="font-display text-xl font-bold tracking-wide text-ink-1/90 md:text-2xl">{w}</span>
          <span className="text-accent" aria-hidden="true">✦</span>
        </span>
      ))}
    </div>
  );
}

/** Slow scrolling ribbon of genre words and kanji under the hero. */
export function AnimeMarquee() {
  return (
    <div
      aria-hidden="true"
      data-lite-hide="true"
      className="anime-marquee relative overflow-hidden border-y border-accent/30 bg-black/30 py-3 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
    >
      <div className="anime-marquee-track flex w-max">
        <Half />
        <Half />
      </div>
    </div>
  );
}
