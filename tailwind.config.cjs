/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#0e3b36",
          deep: "#092a26",
          hover: "#15514a",
          soft: "#e8f2ef",
          muted: "#1c4d46"
        },
        ink: "#122622",
        muted: "#536862",
        subtle: "#7a8f89",
        line: "#dde7e3",
        paper: "#f3f6f4",
        amber: {
          DEFAULT: "#ffb21a",
          strong: "#d48806",
          soft: "#fff6dd"
        },
        sage: {
          DEFAULT: "#1f8a63",
          soft: "#e8f5ef"
        },
        sky: {
          soft: "#edf3fb",
          ink: "#2d528a"
        }
      },
      fontFamily: {
        sans: ["Figtree", "system-ui", "-apple-system", "sans-serif"],
        display: ["Bricolage Grotesque", "Figtree", "sans-serif"]
      },
      boxShadow: {
        card: "0 1px 2px rgba(14, 59, 54, 0.04), 0 8px 24px -12px rgba(14, 59, 54, 0.08)",
        "card-hover": "0 4px 12px rgba(14, 59, 54, 0.06), 0 18px 34px -16px rgba(14, 59, 54, 0.14)",
        float: "0 12px 32px -10px rgba(9, 42, 38, 0.28)"
      }
    }
  },
  plugins: []
};
