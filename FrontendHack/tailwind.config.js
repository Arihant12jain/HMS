/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#1F2A44', light: '#2C3A5C', dark: '#151D30' },
        forest: { DEFAULT: '#2F4A3A', light: '#3D5E4B' },
        gold: { DEFAULT: '#B08D57', light: '#C9A974', dark: '#8A6B3D' },
        burgundy: { DEFAULT: '#7A2E3A', light: '#934050' },
        ink: { DEFAULT: '#2B2B2B', soft: '#55524C', muted: '#6B675F' },
        line: { DEFAULT: '#E4DFD3', strong: '#D2CBBB' },
        ivory: '#FAF7F0',
        sage: '#EEF2EC',
        mist: '#EDF2F7',
        sand: '#F5EFE4',
        paper: '#FFFDF8',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Source Sans 3"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(31,42,68,0.05), 0 2px 8px rgba(31,42,68,0.04)',
        lift: '0 4px 12px rgba(31,42,68,0.08), 0 12px 28px rgba(31,42,68,0.07)',
      },
      maxWidth: { content: '72rem' },
    },
  },
  plugins: [],
};
