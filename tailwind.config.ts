import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{vue,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          base: '#0B0E16',
          card: '#141926',
          elevated: '#1B2234',
          hover: '#232C42',
        },
        arcadeLine: {
          DEFAULT: '#273147',
          bright: '#3A4A6B',
        },
        ink: {
          primary: '#F1F5F9',
          secondary: '#9BA8C0',
          muted: '#6B7A94',
        },
        hp: {
          deep: '#A83B3B',
          bright: '#D45852',
        },
        mp: {
          deep: '#2E5EA8',
          bright: '#5288D8',
        },
        champagne: {
          DEFAULT: '#D4A84F',
          soft: '#E3C37D',
        },
        jade: {
          DEFAULT: '#3B8E76',
          soft: '#62B39B',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif TC"', 'serif'],
        sans: ['"Noto Sans TC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
