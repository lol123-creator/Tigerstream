// TigerStream wordmark: three claw slashes (the mark) plus the name with
// three thin diagonal cuts through it, as if a tiger raked its claws
// across the text. The cuts are a CSS mask, so they stay see-through on
// any background. Lite Mode strips masks/filters globally, which just
// leaves clean text and flat slashes.

const CUTS =
  'linear-gradient(112deg,#000 0 24%,transparent 24% 26.5%,#000 26.5% 50%,transparent 50% 52.5%,#000 52.5% 76%,transparent 76% 78.5%,#000 78.5%)';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`font-brand inline-flex items-center gap-2.5 font-semibold tracking-tight text-ink-1 ${className}`}
    >
      <svg
        viewBox="0 0 30 30"
        aria-hidden="true"
        className="h-[1.55em] w-[1.55em] shrink-0 fill-accent"
        style={{ overflow: 'visible', filter: 'drop-shadow(0 0 6px rgba(127,184,217,0.5))' }}
      >
        <path transform="translate(-9 3)" d="M21 1Q13 14 9 27Q19 14 21 1Z" />
        <path d="M21 1Q13 14 9 27Q19 14 21 1Z" />
        <path transform="translate(8 2)" d="M21 1Q13 14 9 27Q19 14 21 1Z" />
      </svg>
      <span style={{ WebkitMaskImage: CUTS, maskImage: CUTS }}>TigerStream</span>
    </span>
  );
}
