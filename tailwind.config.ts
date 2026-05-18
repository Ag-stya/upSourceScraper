import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f7ff',
          100: '#dfeeff',
          200: '#b8dbff',
          300: '#79bfff',
          400: '#339dff',
          500: '#0070f3',
          600: '#005ad4',
          700: '#0047ab',
          800: '#003d8f',
          900: '#003476',
          950: '#001d45',
        },
        surface: {
          0: '#ffffff',
          50: '#faf9f7',
          100: '#f5f3f0',
          200: '#ebe8e3',
          300: '#d9d4cc',
          400: '#b8b0a4',
        },
        ink: {
          900: '#1a1714',
          800: '#2d2a26',
          700: '#45413b',
          600: '#5e5950',
          500: '#7a746a',
          400: '#9e9788',
          300: '#b8b0a4',
        },
        accent: {
          amber: '#e8973f',
          green: '#2d9d6f',
          red: '#d94545',
          purple: '#7c5cbf',
          teal: '#2aa198',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        'card': '0 1px 3px rgba(26,23,20,0.06), 0 1px 2px rgba(26,23,20,0.04)',
        'card-hover': '0 10px 25px rgba(26,23,20,0.08), 0 4px 10px rgba(26,23,20,0.04)',
        'elevated': '0 20px 40px rgba(26,23,20,0.1), 0 8px 16px rgba(26,23,20,0.06)',
        'inner-glow': 'inset 0 1px 0 rgba(255,255,255,0.6)',
      },
      borderRadius: {
        'xl': '0.875rem',
        '2xl': '1.25rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'count-up': 'countUp 0.6s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        countUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
