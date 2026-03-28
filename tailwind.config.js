/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1f2933",
        mist: "#f7f5ef",
        paper: "#fdfcf9",
        brand: "#2f5f65"
      },
      boxShadow: {
        soft: "0 6px 20px rgba(16, 24, 40, 0.06)"
      }
    }
  },
  plugins: []
};
