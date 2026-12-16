/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060B19',
          900: '#0B132B',
          800: '#1C2541',
          700: '#27355E'
        },
        cyber: {
          blue: '#0EA5E9',
          teal: '#14B8A6'
        }
      }
    }
  },
  plugins: []
};
