/** @type {import('tailwindcss').Config} */

/**
 * Colour tokens are driven by CSS variables (see `src/app/globals.css`) so the
 * same class names work across the dark, light and high-contrast themes.
 * The `rgb(var(--x) / <alpha-value>)` form keeps Tailwind opacity modifiers
 * (e.g. `bg-card/80`) working.
 */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        background: token("background"),
        surface: token("surface"),
        card: token("card"),
        raised: token("raised"),
        border: token("border"),
        "border-strong": token("border-strong"),
        foreground: token("foreground"),
        body: token("body"),
        muted: token("muted"),
        /** Subtle overlay colour: white in dark themes, dark in light. */
        overlay: token("overlay"),
        primary: {
          DEFAULT: token("primary"),
          light: token("primary-light"),
          dark: token("primary-dark"),
        },
        accent: token("accent"),
        positive: token("positive"),
        negative: token("negative"),
        warning: token("warning"),
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        card:
          "0 1px 0 0 rgb(var(--c-overlay) / 0.03) inset, 0 20px 40px -24px rgb(var(--c-shadow) / 0.8)",
        glow: "0 0 0 1px rgb(var(--c-primary) / 0.25), 0 12px 40px -12px rgb(var(--c-primary) / 0.45)",
        "glow-positive": "0 12px 40px -16px rgb(var(--c-positive) / 0.55)",
        "glow-negative": "0 12px 40px -16px rgb(var(--c-negative) / 0.55)",
      },
      backgroundImage: {
        "grid-fade":
          "radial-gradient(circle at 50% 0%, rgb(var(--c-primary) / 0.14), transparent 55%)",
        "card-sheen":
          "linear-gradient(140deg, rgb(var(--c-overlay) / 0.05) 0%, rgb(var(--c-overlay) / 0) 45%)",
        "brand-gradient": "linear-gradient(135deg, #3b82f6 0%, #22d3ee 100%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [],
};
