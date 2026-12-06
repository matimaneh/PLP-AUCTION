/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        plp: {
          bg: '#010C1E',
          surface: '#07162E',
          card: '#0B1E3D',
          border: '#18325B',
          gold: '#E5B05C',
          goldBright: '#F5C451',
          red: '#D63838',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', '"Oswald"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
