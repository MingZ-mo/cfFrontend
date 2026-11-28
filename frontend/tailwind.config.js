/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: "#FAF7F2",
          warm: "#F3E5D0",
          sand: "#EADBC8",
          dune: "#E7D3BC",
        },
        espresso: {
          DEFAULT: "#1C1410",
          soft: "#5C4D43",
          muted: "#8C7A6B",
        },
        roast: {
          DEFAULT: "#8B4A24",
          hover: "#6E3818",
          soft: "#A86238",
        },
        crema: {
          DEFAULT: "#C89252",
          soft: "#DFB885",
        },
        coffee: {
          50: "#fdf8f3",
          100: "#f7ede0",
          200: "#eed9bf",
          300: "#e3bf98",
          400: "#d69d6f",
          500: "#cb7f4f",
          600: "#be6943",
          700: "#8b4a24",
          800: "#6e3818",
          900: "#4b2611",
          950: "#1c1410",
        },
        cream: {
          50: "#fdfcfb",
          100: "#faf7f2",
          200: "#f3e5d0",
          300: "#eadbc8",
          400: "#e7d3bc",
          500: "#d4bca6",
          600: "#c5a489",
          700: "#b08968",
          800: "#8f6f55",
          900: "#745a46",
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', "system-ui", "-apple-system", "sans-serif"],
        display: ['"Playfair Display"', "Georgia", "serif"],
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      animation: {
        "fade-in": "fadeIn 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        "fade-up": "fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-up": "slideUp 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        "slide-down": "slideDown 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideDown: {
          "0%": { transform: "translateY(-8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
