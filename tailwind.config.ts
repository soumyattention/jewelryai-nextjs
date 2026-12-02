import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'inter': ['Inter', 'sans-serif'],
        // /ringbuilder (RingCraft)
        'rb-display': ['var(--font-rb-display)', 'Cormorant Garamond', 'Georgia', 'serif'],
        'rb-ui': ['var(--font-rb-ui)', 'Inter', 'system-ui', 'sans-serif'],
      },
      screens: {
        'xs': '475px',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-left': 'env(safe-area-inset-left)',
        'safe-right': 'env(safe-area-inset-right)',
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // /ringbuilder (RingCraft) palette — see src/app/ringbuilder/ringbuilder.css
        rb: {
          charcoal: '#1A1A1C',
          ivory: '#F7F4EE',
          // Resolved through a CSS var so a jeweler's accent colour can override
          // it per page. Opacity modifiers do not work on var-based colours —
          // use an opacity utility instead of rb-gold/50.
          gold: 'var(--rb-gold, #B99860)',
          taupe: '#8C8578',
          line: '#E5E0D6',
        },
        gold: {
          50: '#fefdf8',
          100: '#fef7cd',
          200: '#feee9b',
          300: '#fde047',
          400: '#facc15',
          500: '#d4af37',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
        },
      },
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['0.875rem', { lineHeight: '1.25rem' }],
        'base': ['1rem', { lineHeight: '1.5rem' }],
        'lg': ['1.125rem', { lineHeight: '1.75rem' }],
        'xl': ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
        '5xl': ['3rem', { lineHeight: '1' }],
        '6xl': ['3.75rem', { lineHeight: '1' }],
      },
      minHeight: {
        '48': '3rem',
      },
      maxWidth: {
        'screen-xs': '475px',
      },
    },
  },
  plugins: [],
};

export default config;
