/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          900: '#0B2116',
          800: '#0E2A1C',
          700: '#16432C',
          600: '#1E5C3C',
          500: '#267A50',
          100: '#E6EFEA',
          50: '#F2F7F4',
        },
        stone: {
          canvas: '#F8F7F4',
          card: '#FFFFFF',
          subtle: '#F3F1EC',
        },
        amber: {
          600: '#D97706',
          500: '#F59E0B',
          100: '#FEF3C7',
          50: '#FFFBEB',
        },
      },
    },
  },
  plugins: [],
};
