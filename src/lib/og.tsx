import { ImageResponse } from 'next/og';
import { getTrendingToday } from '@/lib/tmdb/service';
import { tmdbImage } from '@/lib/tmdb-images';

/**
 * Link-preview cards (what shows up when someone pastes a TigerStream link
 * into Discord, WhatsApp, iMessage, X, Slack...). Built with Satori, so only
 * flexbox layouts and simple CSS - no filters, no CSS variables.
 */

export const OG_SIZE = { width: 1200, height: 630 };

const NAVY = '#070D1A';

const imgUrl = (path: string, size: 'w342' | 'w780') =>
  path.startsWith('http') || path.startsWith('data:') ? path : tmdbImage(path, size);
const ACCENT = '#7FB8D9';
const INK = '#E7EDF6';

/** The three claw slashes from the logo, as a standalone SVG. */
function Claws({ size = 64, color = ACCENT }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30">
      <path transform="translate(-9 3)" d="M21 1Q13 14 9 27Q19 14 21 1Z" fill={color} />
      <path d="M21 1Q13 14 9 27Q19 14 21 1Z" fill={color} />
      <path transform="translate(8 2)" d="M21 1Q13 14 9 27Q19 14 21 1Z" fill={color} />
    </svg>
  );
}

function Star({ color = '#0A1F2B' }: { color?: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24">
      <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1z" fill={color} />
    </svg>
  );
}

function Wordmark({ size = 34 }: { size?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Claws size={size * 1.3} />
      <span style={{ fontSize: size, fontWeight: 800, color: INK, letterSpacing: '-0.02em' }}>TigerStream</span>
    </div>
  );
}

function Pill({ children, solid = false }: { children: React.ReactNode; solid?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '10px 22px',
        whiteSpace: 'nowrap',
        borderRadius: 999,
        fontSize: 24,
        fontWeight: 700,
        color: solid ? '#0A1F2B' : INK,
        background: solid ? ACCENT : 'rgba(255,255,255,0.1)',
        border: solid ? 'none' : '1px solid rgba(159,184,214,0.3)',
      }}
    >
      {children}
    </div>
  );
}

/** The site-wide card: bold promise, trending poster fan, clear call to action. */
export function HomeOgCard({ posters }: { posters: string[] }) {
  const rot = [-9, 0, 9];
  const lift = [34, 0, 34];
  posters = posters.slice(0, 3);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        background: `radial-gradient(60% 70% at 15% 0%, rgba(40,110,220,0.55), ${NAVY} 70%)`,
        fontFamily: 'system-ui, sans-serif',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          right: -120,
          top: -140,
          width: 760,
          height: 760,
          borderRadius: 999,
          background: 'radial-gradient(circle, rgba(127,184,217,0.35), rgba(7,13,26,0) 70%)',
        }}
      />

      {posters.length > 0 ? (
        <div style={{ position: 'absolute', right: -30, bottom: -40, display: 'flex', alignItems: 'flex-end' }}>
          {posters.map((src, i) => (
            <img
              key={src + i}
              src={src}
              width={240}
              height={360}
              style={{
                marginLeft: i === 0 ? 0 : -60,
                borderRadius: 22,
                border: '2px solid rgba(255,255,255,0.35)',
                transform: `translateY(${lift[i % 3]}px) rotate(${rot[i % 3]}deg)`,
                boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
              }}
            />
          ))}
        </div>
      ) : (
        <div style={{ position: 'absolute', right: 70, top: 40, display: 'flex', opacity: 0.35 }}>
          <Claws size={560} />
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(to right, ${NAVY} 8%, rgba(7,13,26,0.82) 46%, rgba(7,13,26,0) 70%)`,
        }}
      />

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100%',
          padding: '52px 72px 56px',
          width: 800,
        }}
      >
        <Wordmark />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: 78,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: '-0.035em',
              color: '#fff',
            }}
          >
            <span>Your next</span>
            <span style={{ color: ACCENT }}>obsession</span>
            <span>is waiting.</span>
          </div>
          <span style={{ marginTop: 22, fontSize: 28, color: 'rgba(231,237,246,0.78)', lineHeight: 1.3, maxWidth: 700 }}>
            Movies, TV, anime and live sports in one place.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Pill solid>▶  Start watching</Pill>
          <Pill>Movies</Pill>
          <Pill>Anime</Pill>
          <Pill>Live sports</Pill>
        </div>
      </div>
    </div>
  );
}

export async function renderHomeOg() {
  let posters: string[] = [];
  try {
    const trending = await getTrendingToday();
    posters = trending
      .map((t) => t.poster_path)
      .filter((p): p is string => Boolean(p))
      .slice(0, 3)
      .map((p) => tmdbImage(p, 'w342'));
  } catch {
    // no posters - the card still works without them
  }
  return new ImageResponse(<HomeOgCard posters={posters} />, { ...OG_SIZE });
}

interface TitleOg {
  title: string;
  kind: 'Movie' | 'TV series';
  year?: string;
  rating?: number;
  genre?: string;
  overview?: string;
  backdrop?: string | null;
  poster?: string | null;
}

/** A per-title card: backdrop, poster, rating and a "watch now" button. */
export function renderTitleOg(t: TitleOg) {
  const blurb = (t.overview ?? '').trim();
  const short = blurb.length > 150 ? `${blurb.slice(0, 147).trimEnd()}…` : blurb;
  const backdrop = t.backdrop ? imgUrl(t.backdrop, 'w780') : null;
  const poster = t.poster ? imgUrl(t.poster, 'w342') : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          background: NAVY,
          fontFamily: 'system-ui, sans-serif',
          overflow: 'hidden',
        }}
      >
        {backdrop && (
          <img src={backdrop} width={1200} height={630} style={{ position: 'absolute', inset: 0, objectFit: 'cover' }} />
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(to right, ${NAVY} 6%, rgba(7,13,26,0.88) 42%, rgba(7,13,26,0.35) 100%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(to top, ${NAVY} 0%, rgba(7,13,26,0) 45%)`,
          }}
        />

        {poster && (
          <img
            src={poster}
            width={290}
            height={435}
            style={{
              position: 'absolute',
              right: 80,
              top: 100,
              borderRadius: 26,
              border: '2px solid rgba(255,255,255,0.4)',
              transform: 'rotate(4deg)',
              boxShadow: '0 30px 70px rgba(0,0,0,0.65)',
            }}
          />
        )}

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', padding: '52px 72px', width: 820 }}>
          <Wordmark size={30} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 56, fontSize: 26, fontWeight: 700 }}>
            <span style={{ color: ACCENT }}>{t.kind}</span>
            {t.year && <span style={{ color: 'rgba(231,237,246,0.7)' }}>{t.year}</span>}
            {t.genre && <span style={{ color: 'rgba(231,237,246,0.7)' }}>{t.genre}</span>}
            {t.rating && t.rating > 0 ? (
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#0A1F2B',
                  background: ACCENT,
                  padding: '4px 16px 4px 12px',
                  borderRadius: 999,
                }}
              >
                <Star />
                {t.rating.toFixed(1)}
              </span>
            ) : null}
          </div>

          <span
            style={{
              marginTop: 18,
              fontSize: t.title.length > 26 ? 66 : 82,
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: '-0.035em',
              color: '#fff',
              maxWidth: 760,
            }}
          >
            {t.title}
          </span>

          {short && (
            <span style={{ marginTop: 20, fontSize: 26, lineHeight: 1.35, color: 'rgba(231,237,246,0.8)', maxWidth: 700 }}>
              {short}
            </span>
          )}

          <div style={{ display: 'flex', marginTop: 'auto' }}>
            <Pill solid>▶  Watch now on TigerStream</Pill>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
