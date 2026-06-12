/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'dark-bg': '#1a1a1e',
        'dark-panel': '#2a2a30',
        'dark-border': '#3a3a40',
        'accent-cyan': '#00e5ff',
        'accent-red': '#ff4444',
        'accent-amber': '#ffaa00',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
