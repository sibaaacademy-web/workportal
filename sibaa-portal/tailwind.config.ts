import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sibaa: {
          navy: "#0F2547",
          blue: "#1D4ED8",
          red: "#DC2626",
          sakura: "#FFF1F2",
          sky: "#EFF6FF",
        },
      },
    },
  },
  plugins: [],
};
export default config;
