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
  plugins: [
    function ({ addUtilities }) {
      const newUtilities = {
        '.scrollbar-thin::-webkit-scrollbar': {
          width: '8px',
          height: '8px',
        },
        '.scrollbar-thin::-webkit-scrollbar-track': {
          borderRadius: '4px',
        },
        '.scrollbar-thin::-webkit-scrollbar-thumb': {
          borderRadius: '4px',
          transition: 'background-color 0.2s',
        },
        '.scrollbar-thumb-primary\\/50::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(0, 120, 212, 0.5)',
        },
        '.scrollbar-thumb-primary\\/70::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(0, 120, 212, 0.7)',
        },
        '.scrollbar-track-surface-container::-webkit-scrollbar-track': {
          backgroundColor: 'var(--md-sys-color-surface-container)',
        },
        '.hover\\:scrollbar-thumb-primary\\/70:hover::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(0, 120, 212, 0.7)',
        },
        '.dark .dark\\:scrollbar-thumb-primary-light\\/50::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(144, 202, 249, 0.5)',
        },
        '.dark .dark\\:scrollbar-thumb-primary-light\\/70::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(144, 202, 249, 0.7)',
        },
        '.dark .dark\\:scrollbar-track-surface-container-high::-webkit-scrollbar-track': {
          backgroundColor: 'var(--md-sys-color-surface-container-high)',
        },
        '.dark .dark\\:hover\\:scrollbar-thumb-primary-light\\/70:hover::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(144, 202, 249, 0.7)',
        },
      }
      addUtilities(newUtilities, ['responsive', 'hover', 'dark'])
    }
  ],
}
