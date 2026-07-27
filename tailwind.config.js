/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#4f46e5',
          600: '#4338ca',
          700: '#3730a3',
          800: '#312e81',
          900: '#1e1b4b',
        },
        ink: {
          900: '#0f172a',
          700: '#334155',
          500: '#64748b',
          300: '#94a3b8',
        },
        depth: {
          surface: '#f8fafc',
          shallow: '#eef2ff',
          mid: '#1e2a56',
          deep: '#111a3a',
          abyss: '#0b1229',
        },
        line: '#e2e8f0',
        canvas: '#f8fafc',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06)',
        raised: '0 4px 12px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.06)',
        float: '0 18px 40px rgba(15, 23, 42, 0.14)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      keyframes: {
        drift: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-14px) rotate(-1.2deg)' },
        },
        rise: {
          '0%': { transform: 'translateY(0) scale(0.9)', opacity: '0' },
          '15%': { opacity: '0.55' },
          '100%': { transform: 'translateY(-120vh) scale(1.15)', opacity: '0' },
        },
        sway: {
          '0%, 100%': { transform: 'translateX(0)' },
          '50%': { transform: 'translateX(-22px)' },
        },
        caret: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
      animation: {
        drift: 'drift 9s ease-in-out infinite',
        rise: 'rise 14s linear infinite',
        sway: 'sway 16s ease-in-out infinite',
        caret: 'caret 1.1s step-end infinite',
      },
    },
  },
  plugins: [],
}
