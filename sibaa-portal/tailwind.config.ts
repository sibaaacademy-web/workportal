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
          navy: "#0F2647",
          blue: "#1D4ED8",
          sky: "#38BDF8",
          gold: "#F59E0B",
          slate: "#F8FAFC",
        },
      },
    },
  },
  plugins: [],
};
export default config;
