/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        sc: {
          bg: "var(--bg-base)",
          "bg-2": "var(--bg-2)",
          panel: "rgb(var(--panel-rgb) / 0.9)",
          card: "rgb(var(--card-rgb) / 0.9)",
          hover: "rgb(var(--hover-rgb) / 0.9)",
          line: "rgb(var(--line-rgb) / 0.9)",
          muted: "#9a9aa2",
          text: "#f2f2f2",
        },
        accent: {
          DEFAULT: "rgb(var(--accent-rgb) / <alpha-value>)",
          soft: "rgb(var(--accent-rgb) / 0.16)",
          line: "rgb(var(--accent-rgb) / 0.45)",
        },
      },
      borderRadius: {
        xl2: "18px",
      },
      fontFamily: {
        sans: [
          "Segoe UI Variable Display",
          "Segoe UI",
          "system-ui",
          "ui-sans-serif",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        player: "0 -10px 40px rgba(0,0,0,0.5)",
        cover: "0 14px 34px rgba(0,0,0,0.5)",
      },
      keyframes: {
        fadein: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        popin: {
          from: { opacity: "0", transform: "scale(0.96) translateY(10px)" },
          to: { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        slideup: {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pulsebar: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        fadein: "fadein 280ms ease-out",
        popin: "popin 240ms cubic-bezier(0.16, 1, 0.3, 1)",
        slideup: "slideup 320ms cubic-bezier(0.16, 1, 0.3, 1)",
        pulsebar: "pulsebar 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};