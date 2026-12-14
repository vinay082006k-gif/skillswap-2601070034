/** @type {import('tailwindcss').Config} */
// Palette re-mapped to the soft neumorphic reference: indigo/violet -> orange/peach, navy -> warm charcoal.
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Mulish', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      colors: {
        navy: { 700: '#4a4e5c', 800: '#383b47', 900: '#262830' },
        indigo: { 50: '#fff4e1', 100: '#ffe8c4', 200: '#fdd5a0', 300: '#fcc477', 400: '#f9b04a', 500: '#f6a223', 600: '#f39c12', 700: '#c77a06', 800: '#955a05', 900: '#6b4004' },
        violet: { 500: '#f6a223', 600: '#e8890c' },
      },
      boxShadow: { card: '8px 8px 20px var(--sh-d), -8px -8px 20px var(--sh-l)' },
    },
  },
  plugins: [],
};
