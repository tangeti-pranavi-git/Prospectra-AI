/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: "#000000",
          card: "#121212",
          border: "#262626",
          primary: "#FF6600"
        }

      }
    },
  },
  plugins: [],
}

