import forms from "@tailwindcss/forms";
import containerQueries from "@tailwindcss/container-queries";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
      colors: {
        executive: {
          indigo: "#1a1c2e",
          charcoal: "#0d0d0f",
          gold: "#d4af37",
          emerald: "#064e3b",
        },
      },
    },
  },
  plugins: [forms, containerQueries],
};
