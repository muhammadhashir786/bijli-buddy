/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0e3b36",
        "navy-soft": "#1b3264",
        ink: "#132420",
        muted: "#566862",
        line: "#dde6e2",
        paper: "#f3f6f4",
        yellow: "#ffb21a",
        "yellow-soft": "#fff5d5",
        "blue-soft": "#edf2ff",
        green: "#2b966f"
      },
      fontFamily: {
        sans: ["Figtree", "sans-serif"],
        display: ["Bricolage Grotesque", "sans-serif"]
      }
    }
  },
  plugins: []
};
