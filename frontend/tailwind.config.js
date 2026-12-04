/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#080c14",
        surface: "#0f1624",
        elevated: "#152033",
        input: "#0a0f1a",
        border: {
          DEFAULT: "#1e293b",
          hover: "#334155",
          focus: "#10b981",
        },
        brand: {
          DEFAULT: "#10b981",
          hover: "#059669",
          glow: "rgba(16, 185, 129, 0.18)",
        },
        navy: {
          950: "#060a12",
          900: "#0a111e",
          850: "#0f172a",
          800: "#132036",
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
