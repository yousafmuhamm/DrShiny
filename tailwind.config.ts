import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#031519",
        navy: "#06242b",
        teal: "#0d7c8b",
        aqua: "#3dc0d1",
        ice: "#eaf9fb",
        silver: "#c8d7dc",
        lime: "#c9ff2e",
        charcoal: "#111719",
      },
      boxShadow: {
        glow: "0 0 48px rgba(61, 192, 209, 0.32)",
        soft: "0 24px 80px rgba(3, 21, 25, 0.14)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
