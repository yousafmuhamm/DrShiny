import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      // Colors, fonts, and the rest of the design tokens live in the Tailwind v4
      // `@theme` block in globals.css (the single source of truth). Only the
      // box shadows below are kept here.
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
