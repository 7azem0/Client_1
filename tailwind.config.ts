import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FBF8F3",
        sand: "#F1EAD9",
        ink: "#171717",
        gold: {
          DEFAULT: "#B8963E",
          light: "#D4B86A",
          dark: "#8F7230",
        },
      },
      fontFamily: {
        sans: ["Cairo", "Tahoma", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 30px -12px rgba(23,23,23,0.18)",
      },
    },
  },
  plugins: [],
};

export default config;
