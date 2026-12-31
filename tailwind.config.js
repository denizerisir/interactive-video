/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Bespoke Canvas & Neutral Scale
        canvas: 'var(--bg-canvas)',
        surface: {
          DEFAULT: 'var(--bg-surface)',
          subtle: 'var(--bg-surface-subtle)',
          elevated: 'var(--bg-surface-elevated)',
          border: 'var(--border-subtle)',
          container: 'var(--bg-surface-subtle)',
          'container-high': 'var(--bg-surface-elevated)',
        },
        // Brand & Accent Colors (Crafted Forest / Slate Palette)
        brand: {
          DEFAULT: 'var(--brand-primary)',
          hover: 'var(--brand-hover)',
          dark: 'var(--brand-dark)',
          light: 'var(--brand-light)',
          subtle: 'var(--brand-subtle)',
        },
        // Backward compatibility mappings
        primary: {
          DEFAULT: 'var(--brand-primary)',
          light: 'var(--brand-light)',
          dark: 'var(--brand-dark)',
        },
        'on-primary': '#FFFFFF',
        'primary-light': 'var(--brand-light)',
        'primary-dark': 'var(--brand-dark)',
        'primary-container': 'var(--brand-subtle)',
        'on-primary-container': 'var(--brand-dark)',
        secondary: {
          DEFAULT: 'var(--brand-secondary)',
          light: 'var(--brand-secondary-light)',
          dark: 'var(--brand-secondary-dark)',
          container: 'var(--bg-surface-subtle)',
        },
        'on-secondary': 'var(--text-primary)',
        'on-surface': 'var(--text-primary)',
        'on-surface-variant': 'var(--text-secondary)',
        outline: 'var(--border-subtle)',
        error: '#D9383A',
        'error-container': 'var(--error-subtle)',
        'on-error': '#FFFFFF',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'xs': '4px',
        'sm': '6px',
        'md': '10px',
        'lg': '14px',
        'xl': '18px',
        '2xl': '24px',
        'md3-large': '16px',
        'md3-xl': '20px',
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(15, 23, 42, 0.04)',
        'card': '0 1px 3px rgba(15, 23, 42, 0.04), 0 6px 16px -4px rgba(15, 23, 42, 0.06)',
        'card-hover': '0 2px 4px rgba(15, 23, 42, 0.04), 0 12px 28px -4px rgba(15, 23, 42, 0.09)',
        'float': '0 10px 30px -10px rgba(15, 23, 42, 0.12)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 180ms ease-out',
      },
    },
  },
  darkMode: 'class',
  plugins: [
    function ({ addUtilities }) {
      const newUtilities = {
        '.scrollbar-thin::-webkit-scrollbar': {
          width: '6px',
          height: '6px',
        },
        '.scrollbar-thin::-webkit-scrollbar-track': {
          backgroundColor: 'transparent',
        },
        '.scrollbar-thin::-webkit-scrollbar-thumb': {
          backgroundColor: 'var(--border-strong)',
          borderRadius: '9999px',
        },
        '.scrollbar-thin::-webkit-scrollbar-thumb:hover': {
          backgroundColor: 'var(--text-muted)',
        },
      }
      addUtilities(newUtilities, ['responsive', 'hover', 'dark'])
    }
  ],
}
