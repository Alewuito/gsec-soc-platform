/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Google Internal SecOps / Enterprise Material 3 tokens
        secops: {
          canvas: '#131314',
          surface: '#1e1f20',
          hover: '#282a2c',
          border: '#3c4043',
          text: '#e8eaed',
          secondary: '#9aa0a6',
          muted: '#5f6368',
          blue: '#8ab4f8',
          red: '#f28b82',
          amber: '#fdd663',
          green: '#81c995',
          light: {
            canvas: '#f8f9fa',
            surface: '#ffffff',
            border: '#dadce0',
            text: '#202124',
            secondary: '#5f6368',
            blue: '#1a73e8',
            red: '#d93025',
            amber: '#f29900',
            green: '#1e8e3e',
          },
        },
        g: {
          red: '#EA4335',
          green: '#34A853',
          yellow: '#FBBC05',
          dark: '#202124',
          gray: '#5F6368',
          light: '#F8F9FA',
        },
        obsidian: {
          950: '#131314',
          900: '#1e1f20',
          850: '#282a2c',
          800: '#3c4043',
          700: '#5f6368',
          600: '#9aa0a6',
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
