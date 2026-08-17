/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--surface-2) / <alpha-value>)',
        'surface-3': 'rgb(var(--surface-3) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        'ink-muted': 'rgb(var(--ink-muted) / <alpha-value>)',
        'ink-faint': 'rgb(var(--ink-faint) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        teal: 'rgb(var(--teal) / <alpha-value>)',
        'teal-deep': 'rgb(var(--teal-deep) / <alpha-value>)',
        'teal-tint': 'rgb(var(--teal-tint) / <alpha-value>)',
        amber: 'rgb(var(--amber) / <alpha-value>)',
        'amber-tint': 'rgb(var(--amber-tint) / <alpha-value>)',
        navy: 'rgb(var(--navy) / <alpha-value>)',
        'navy-tint': 'rgb(var(--navy-tint) / <alpha-value>)',
        success: 'rgb(var(--success) / <alpha-value>)',
        'success-tint': 'rgb(var(--success-tint) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        'danger-tint': 'rgb(var(--danger-tint) / <alpha-value>)',
        info: 'rgb(var(--info) / <alpha-value>)',
        'info-tint': 'rgb(var(--info-tint) / <alpha-value>)',
      },
      borderRadius: {
        card: 12,
        sheet: 16,
      },
    },
  },
  plugins: [],
};
