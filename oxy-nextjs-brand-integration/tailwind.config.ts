import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        oxy: {
          navy: {
            950: "#050c23",
            900: "#07152f",
            800: "#0a1f4a",
            700: "#0d2d6b",
          },
          blue: {
            700: "#0757d8",
            600: "#1a6fff",
            500: "#168bff",
            400: "#4dafff",
          },
          cyan: {
            500: "#00d9f5",
            400: "#33e1f7",
            300: "#66e9f9",
          },
          violet: {
            600: "#6b2eff",
            500: "#7c3cff",
            400: "#9d6bff",
          },
          text: "#f5f8ff",
          muted: "#a9b8d2",
          border: "#1e3a5f",
        },
      },
      backgroundImage: {
        "oxy-gradient": "linear-gradient(115deg, #00d9f5 0%, #168bff 52%, #7c3cff 100%)",
        "oxy-gradient-subtle": "linear-gradient(115deg, rgba(0, 217, 245, 0.1) 0%, rgba(22, 139, 255, 0.1) 52%, rgba(124, 60, 255, 0.1) 100%)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      container: {
        center: true,
        padding: "1.5rem",
        screens: {
          sm: "640px",
          md: "768px",
          lg: "1024px",
          xl: "1120px",
          "2xl": "1280px",
        },
      },
    },
  },
  plugins: [],
};

export default config;