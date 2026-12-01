import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // "Midnight" palette - deep navy ground, blue-tinted type and the
        // same sky-blue accent as before. Token names are
        // unchanged from the previous theme, so every component that
        // uses accent / surface / ink / glass re-themes automatically.
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          hover: 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
        },
        surface: {
          DEFAULT: '#0B1220',
          card: '#141D2E',
        },
        // Blue-tinted text scale - muted tones keep the blue hue
        // instead of drifting to neutral gray.
        ink: {
          1: '#E7EDF6', // primary, off-white, blue-tinted
          2: '#A9BAD1', // secondary
          3: '#78899F', // tertiary / muted
          4: '#4F5D72', // faint / disabled
        },
        line: 'rgba(159,184,214,0.10)',
        glass: {
          border: 'rgba(159,184,214,0.18)',
          fill: 'rgba(255,255,255,0.06)',
          strong: 'rgba(255,255,255,0.10)',
        },
      },
      fontFamily: {
        display: ['var(--font-bricolage)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        brand: ['var(--font-brand)', 'var(--font-bricolage)', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(to top, rgb(11,18,32) 0%, transparent 45%)',
        'card-shine': 'linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.03) 50%, transparent 60%)',
        'ambient-glow':
          'radial-gradient(60% 60% at 50% 40%, rgba(127,184,217,0.12) 0%, transparent 70%)',
      },
      boxShadow: {
        glow: '0 0 18px rgb(var(--accent-rgb) / 0.22)',
        'glow-lg': '0 8px 30px rgb(var(--accent-rgb) / 0.28)',
        glass: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 10px 40px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
