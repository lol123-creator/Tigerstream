/** Colours, moods and helpers shared by the genres atlas and genre pages. */

export interface GenreLook {
  from: string;
  to: string;
}

const LOOKS: [RegExp, GenreLook][] = [
  [/action/i, { from: '#ff5e3a', to: '#ff2d75' }],
  [/adventure|epic|survival/i, { from: '#f59e0b', to: '#ef4444' }],
  [/animat/i, { from: '#22d3ee', to: '#6366f1' }],
  [/comedy|dramedy/i, { from: '#facc15', to: '#fb7185' }],
  [/crime|heist/i, { from: '#475569', to: '#be123c' }],
  [/documentary/i, { from: '#10b981', to: '#0ea5e9' }],
  [/drama/i, { from: '#8b5cf6', to: '#ec4899' }],
  [/family|kids/i, { from: '#34d399', to: '#facc15' }],
  [/fantasy|fairy/i, { from: '#a855f7', to: '#22d3ee' }],
  [/history|biopic/i, { from: '#b45309', to: '#78350f' }],
  [/horror|slasher|monster|body/i, { from: '#7f1d1d', to: '#1f2937' }],
  [/music/i, { from: '#ec4899', to: '#f59e0b' }],
  [/mystery/i, { from: '#4338ca', to: '#0f172a' }],
  [/romance|romantic/i, { from: '#f43f5e', to: '#fb923c' }],
  [/sci|space|superhero/i, { from: '#2563eb', to: '#06b6d4' }],
  [/thriller/i, { from: '#0f766e', to: '#1e293b' }],
  [/war|political/i, { from: '#4d5b3a', to: '#1f2937' }],
  [/western/i, { from: '#c2410c', to: '#78350f' }],
  [/reality|talk|news|soap/i, { from: '#ec4899', to: '#8b5cf6' }],
];

export function genreLook(name: string): GenreLook {
  for (const [re, look] of LOOKS) if (re.test(name)) return look;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return { from: `hsl(${h} 75% 52%)`, to: `hsl(${(h + 50) % 360} 70% 38%)` };
}

export interface Mood {
  slug: string;
  label: string;
  emoji: string;
  blurb: string;
  /** TMDB with_genres; "|" means any of these. */
  movie: string;
  tv: string;
}

export const MOODS: Mood[] = [
  { slug: 'cozy', label: 'Cozy night', emoji: '🧸', blurb: 'Warm, easy and feel-good', movie: '35|10749|10751', tv: '35|10751' },
  { slug: 'thrilling', label: 'Edge of my seat', emoji: '⚡', blurb: 'Tense, fast and gripping', movie: '53|28', tv: '10759|80' },
  { slug: 'mind', label: 'Mind-bending', emoji: '🌀', blurb: 'Twists, puzzles and big ideas', movie: '878|9648', tv: '10765|9648' },
  { slug: 'heartfelt', label: 'Heartfelt', emoji: '💞', blurb: 'Stories that stay with you', movie: '18|10749', tv: '18' },
  { slug: 'laugh', label: 'Make me laugh', emoji: '😂', blurb: 'Pure comedy', movie: '35', tv: '35' },
  { slug: 'scary', label: 'Scare me', emoji: '👻', blurb: 'Lights off, volume up', movie: '27|53', tv: '9648' },
  { slug: 'epic', label: 'Epic adventure', emoji: '🗡️', blurb: 'Big worlds and bigger stakes', movie: '12|14|28', tv: '10759|10765' },
  { slug: 'real', label: 'Real stories', emoji: '🎥', blurb: 'Documentaries and history', movie: '99|36', tv: '99' },
  { slug: 'family', label: 'Family night', emoji: '🍿', blurb: 'Something for everyone', movie: '10751|16', tv: '10751|16' },
];

export function getMood(slug: string | undefined): Mood | undefined {
  return MOODS.find((m) => m.slug === slug);
}
