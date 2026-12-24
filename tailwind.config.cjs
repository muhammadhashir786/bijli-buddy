/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./public/**/*.{html,js}"],
  theme: {
    extend: {
      colors: {
        navy: "#102451",
        "navy-soft": "#1b3264",
        ink: "#17284c",
        muted: "#74809a",
        line: "#e7eaf1",
        paper: "#f3f5f9",
        yellow: "#ffc629",
        "yellow-soft": "#fff5d5",
        "blue-soft": "#edf2ff",
        green: "#2b966f"
      },
      fontFamily: {
        sans: ["DM Sans", "sans-serif"],
        display: ["Space Grotesk", "sans-serif"]
      }
    }
  },
  plugins: []
};
