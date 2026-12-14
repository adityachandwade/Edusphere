/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15,18,48,0.04), 0 10px 24px -14px rgba(15,18,48,0.14)",
        lift: "0 2px 4px rgba(15,18,48,0.05), 0 18px 34px -14px rgba(79,70,229,0.30)",
        dock: "0 -2px 14px -6px rgba(15,18,48,0.12), 0 14px 34px -10px rgba(15,18,48,0.28)",
      },
    },
  },
  plugins: [],
};