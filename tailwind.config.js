/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Palette "marché" — encre, sable, rouille, sauge
        ink: {
          50: '#f4f6f6',
          100: '#dfe4e4',
          200: '#b9c4c4',
          300: '#8ea0a0',
          400: '#5f7676',
          500: '#3f5555',
          600: '#2d4141',
          700: '#22312f', // primaire foncé
          800: '#182422',
          900: '#0f1716',
        },
        sable: {
          50: '#fdfbf5',
          100: '#f8f1de',
          200: '#f0e2bd',
          300: '#e5cd8e',
          400: '#d8b25f',
          500: '#c8973c', // accent doré
          600: '#a8772c',
          700: '#815a23',
        },
        rouille: {
          400: '#d97452',
          500: '#c15737', // accent alerte/action
          600: '#a3452b',
        },
        sauge: {
          400: '#7fa38a',
          500: '#5c8468', // accent succès
          600: '#456650',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
        body: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15,23,22,0.06), 0 4px 16px rgba(15,23,22,0.06)',
      },
    },
  },
  plugins: [],
}
