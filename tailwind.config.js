/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        skyDeep: '#173466',
        skyMid: '#2D4C96',
        wisteriaDeep: '#5B4899',
        wisteriaSoft: '#A78BFA',
        cerulean: '#60A5FA',
        sunbeam: '#FDE68A',
        champagne: '#F5B759',
        pearl: '#FDFCFF',
        ink: '#1E1B4B',
      },
      fontFamily: {
        display: ['"Shippori Mincho"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['"Plus Jakarta Sans"', '"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 24px -6px rgba(15, 23, 62, 0.45), 0 2px 6px rgba(15, 23, 62, 0.25)',
        cardHover: '0 18px 34px -8px rgba(15, 23, 62, 0.55), 0 0 18px rgba(167, 139, 250, 0.45)',
        die: '0 6px 14px -2px rgba(15, 23, 62, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      },
    },
  },
  plugins: [],
};
