/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Uber-leaning neutral base: near-black primary actions on white surfaces.
        ink: {
          DEFAULT: '#0D0D0D',
          900: '#0D0D0D',
          800: '#1F1F1F',
          700: '#2E2E2E',
        },
        // Existing product green, kept for confirm/success and the map route.
        brand: {
          50: '#ECFDF3',
          100: '#DCFCE7',
          500: '#16A34A',
          600: '#15803D',
          700: '#166534',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F7F7F8',
          sunken: '#F0F0F2',
        },
        line: {
          DEFAULT: '#E4E4E7',
          strong: '#CFCFD4',
        },
        muted: {
          DEFAULT: '#6B6B73',
          strong: '#4A4A52',
          soft: '#9A9AA2',
        },
        danger: '#DC2626',
        warning: '#B45309',
        info: '#2563EB',
        tier: {
          basic: '#15803D',
          economy: '#D97706',
          premium: '#2563EB',
        },
      },
      borderRadius: {
        sheet: '24px',
        card: '16px',
        tile: '12px',
      },
      fontSize: {
        display: ['32px', { lineHeight: '38px' }],
        title: ['24px', { lineHeight: '30px' }],
      },
    },
  },
  plugins: [],
}
