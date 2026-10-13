/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        g: {
          red: '#EA4335',
          green: '#34A853',
          yellow: '#FBBC05',
          dark: '#202124',
          gray: '#5F6368',
          light: '#F8F9FA',
        },
        obsidian: {
          950: '#0C0D10',
          900: '#121418',
          850: '#191C22',
          800: '#22252D',
          700: '#2E323D',
          600: '#434856',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
