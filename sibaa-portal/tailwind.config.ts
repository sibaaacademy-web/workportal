import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sibaa: {
          navy: "#0F2942",
          navyLight: "#1B3B5A",
          red: "#C81E1E",
          redDark: "#9B1C1C",
          gold: "#D97706",
          surface: "#F8FAFC",
        },
      },
    },
  },
  plugins: [],
};
export default config;
