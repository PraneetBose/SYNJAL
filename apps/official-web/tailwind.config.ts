import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './features/**/*.{js,ts,jsx,tsx,mdx}',
    '../../shared/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          900: '#0A2319',
          800: '#123D2C', // Primary forest green
          700: '#1A533C',
          600: '#23865A', // Secondary green
          500: '#2FA570',
          300: '#8FD3B2',
          100: '#DCEFE3', // Mint
          50: '#F1F8F4',
        },
        brand: {
          bg: '#F6F8F4',
          card: '#FFFFFF',
          text: '#17251D',
          muted: '#718078',
          border: '#E3EAE5',
          warning: '#E7A23B',
          error: '#D9534F',
          info: '#3979A8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        odia: ['"Noto Sans Oriya"', 'Kalinga', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
