/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sibaa: {
          green: "#73A270",
          greenDark: "#5B8758",
          orange: "#FF6337",
          orangeDark: "#E54E24",
          mint: "#7BB092",
          bg: "#F8FAF8",
          slate: "#1E293B",
        },
      },
    },
  },
  plugins: [],
};
