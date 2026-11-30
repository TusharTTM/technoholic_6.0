/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        cyber: {
          bg: '#06080F',
          surface: '#0D111C',
          card: '#131929',
          border: '#1E293B',
          cyan: '#00F0FF',
          purple: '#8B5CF6',
          emerald: '#10B981',
        },
      },
    },
  },
  plugins: [],
};
