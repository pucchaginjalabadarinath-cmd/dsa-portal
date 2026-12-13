/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        canvas: "#F4F4F0",
        surface: "#FFFFFF",
        subtle: "#FAFAF8",
        border: "#D4D4D8",
        ink: {
          primary: "#09090B",
          secondary: "#52525B",
        },
        accent: "#EA580C",
        darkbtn: "#18181B",
        status: {
          teal: "#0F766E",
          amber: "#B45309",
          crimson: "#BE123C",
        },
        brand: {
          50: "#FFF7ED",
          100: "#FFEDD5",
          500: "#EA580C",
          600: "#EA580C",
          700: "#C2410C",
        },
      },
      borderRadius: {
        DEFAULT: "4px",
        sm: "4px",
        md: "4px",
        lg: "4px",
        xl: "4px",
      },
    },
  },
  plugins: [],
};
