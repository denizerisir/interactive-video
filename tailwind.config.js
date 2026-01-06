/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0078D4',
          light: '#90CAF9',
          dark: '#004A87',
        },
        'on-primary': '#FFFFFF',
        'primary-light': '#90CAF9',
        'primary-dark': '#004A87',
        'primary-container': 'var(--md-sys-color-primary-container)',
        'on-primary-container': 'var(--md-sys-color-on-primary-container)',
        secondary: {
          DEFAULT: '#0078D4',
          light: '#90CAF9',
          dark: '#004A87',
          container: 'var(--md-sys-color-primary-container)',
        },
        'on-secondary': 'var(--md-sys-color-on-primary-container)',
        tertiary: {
          DEFAULT: '#0984E3',
          light: '#74B9FF',
          dark: '#0060BB',
          container: '#D6E9FF',
        },
        'on-tertiary': '#FFFFFF',
        surface: {
          DEFAULT: 'var(--md-sys-color-surface)',
          container: 'var(--md-sys-color-surface-container)',
          'container-high': 'var(--md-sys-color-surface-container-high)',
          light: '#FFFFFF',
          dark: '#1C1B1F',
        },
        'on-surface': 'var(--md-sys-color-on-surface)',
        'on-surface-variant': 'var(--md-sys-color-on-surface-variant)',
        outline: 'var(--md-sys-color-outline)',
        error: '#DC3545',
        'error-container': '#F8D7DA',
        'on-error': '#FFFFFF',
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'md3-large': '24px',
        'md3-xl': '28px',
      },
    },
  },
  darkMode: 'class',
  plugins: [],
}
