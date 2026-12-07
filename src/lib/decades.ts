export interface Decade {
  start: number;
  label: string;
  line: string;
  from: string;
  to: string;
}

export const DECADES: Decade[] = [
  { start: 2020, label: '2020s', line: 'Streaming-era hits', from: '#2563eb', to: '#22d3ee' },
  { start: 2010, label: '2010s', line: 'Franchises and prestige TV', from: '#ff5e3a', to: '#ec4899' },
  { start: 2000, label: '2000s', line: 'Blockbusters and DVDs', from: '#64748b', to: '#0ea5e9' },
  { start: 1990, label: '1990s', line: 'Rentals and Oscar nights', from: '#14b8a6', to: '#8b5cf6' },
  { start: 1980, label: '1980s', line: 'Neon, synths and VHS', from: '#ec4899', to: '#06b6d4' },
  { start: 1970, label: '1970s', line: 'New Hollywood grit', from: '#d97706', to: '#65a30d' },
  { start: 1960, label: '1960s', line: 'Swinging, bold and colourful', from: '#f59e0b', to: '#b45309' },
  { start: 1950, label: '1950s', line: 'Golden-age classics', from: '#a8a29e', to: '#57534e' },
];

export function getDecade(slug: string): Decade | undefined {
  return DECADES.find((d) => String(d.start) === slug || d.label === slug);
}
