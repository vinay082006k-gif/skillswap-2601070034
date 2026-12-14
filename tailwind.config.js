/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: { navy: { 900: '#0f1535', 800: '#171f4a', 700: '#1f2a63' } },
      boxShadow: { card: '0 1px 2px rgba(15,21,53,.06), 0 8px 24px -8px rgba(15,21,53,.12)' },
    },
  },
  plugins: [],
};
