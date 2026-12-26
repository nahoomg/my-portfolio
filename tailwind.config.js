/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Archivo Variable"', 'Arial', 'sans-serif'],
      },
      spacing: {
        gutter: 'clamp(1.25rem, 4vw, 4rem)',
      },
    },
  },
  plugins: [],
};
