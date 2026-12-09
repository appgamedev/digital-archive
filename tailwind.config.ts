import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        // Semantic tokens driven by CSS variables (see app/globals.css) so dark mode swaps cleanly.
        background: "rgb(var(--background) / <alpha-value>)",
        foreground: "rgb(var(--foreground) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        "accent-foreground": "rgb(var(--accent-foreground) / <alpha-value>)",
        gold: "rgb(var(--gold) / <alpha-value>)",
        // Raw palette
        cream: { 50: "#FBF7EF", 100: "#F6EFE1", 200: "#EDE2CB", 300: "#E0D0AE" },
        burgundy: { 500: "#8A2335", 600: "#74192B", 700: "#5E1322", 800: "#470E1A", 900: "#2F0911" },
        charcoal: { 700: "#36322F", 800: "#262321", 900: "#1A1816", 950: "#121110" },
        brass: { 300: "#D9BF7F", 400: "#C9A45C", 500: "#B08A3E", 600: "#8E6E2E" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Noto Serif Ethiopic", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Noto Sans Ethiopic", "system-ui", "sans-serif"],
        ethiopic: ["Noto Serif Ethiopic", "Abyssinica SIL", "serif"],
      },
      letterSpacing: { eyebrow: "0.22em" },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "none" } },
        grain: { "0%,100%": { transform: "translate(0,0)" }, "50%": { transform: "translate(-2%,1%)" } },
      },
      animation: {
        "fade-up": "fade-up .7s cubic-bezier(.2,.7,.2,1) both",
        grain: "grain 8s steps(6) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
