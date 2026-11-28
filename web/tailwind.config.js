/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'var(--brand-primary)',
          'primary-hover': 'var(--brand-primary-hover)',
          'primary-fg': 'var(--brand-primary-fg)',
          surface: 'var(--brand-surface)',
          background: 'var(--brand-background)',
          danger: 'var(--brand-danger)',
          text: 'var(--brand-text)',
          'text-muted': 'var(--brand-text-muted)',
          card: 'var(--brand-card)',
          border: 'var(--brand-border)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

