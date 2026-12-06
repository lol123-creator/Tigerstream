import { parseAvatar } from '@/lib/profiles';

/** Renders any kind of profile avatar: a photo, or an emoji on a colour. */
export function AvatarView({
  avatar,
  className = 'h-12 w-12',
  rounded = 'rounded-2xl',
}: {
  avatar: string | null | undefined;
  className?: string;
  rounded?: string;
}) {
  const a = parseAvatar(avatar);
  if (a.kind === 'photo') {
    return (
      <span className={`relative block shrink-0 overflow-hidden ${rounded} ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.src} alt="" className="h-full w-full object-cover" draggable={false} />
      </span>
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden ${rounded} ${className}`}
      style={{ backgroundColor: `${a.color}33` }}
    >
      {/* SVG text scales with whatever size the avatar is drawn at, in every browser. */}
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <text x="50" y="52" fontSize="54" textAnchor="middle" dominantBaseline="central">
          {a.emoji}
        </text>
      </svg>
    </span>
  );
}
