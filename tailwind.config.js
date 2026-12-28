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
        "on-primary": token("on-primary"),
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
        serif: [
          "Iowan Old Style",
          "Palatino Linotype",
          "Palatino",
          "Book Antiqua",
          "Georgia",
          "serif",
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
          "0 1px 0 0 rgb(var(--c-overlay) / 0.02) inset, 0 12px 28px -24px rgb(var(--c-shadow) / 0.5)",
        glow: "0 0 0 1px rgb(var(--c-primary) / 0.35)",
        "glow-positive": "0 10px 30px -18px rgb(var(--c-positive) / 0.5)",
        "glow-negative": "0 10px 30px -18px rgb(var(--c-negative) / 0.5)",
      },
      backgroundImage: {
        "grid-fade": "none",
        "card-sheen": "none",
        "brand-gradient": "linear-gradient(135deg, rgb(var(--c-primary)) 0%, rgb(var(--c-primary-dark)) 100%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "translateY(-6px) scale(0.985)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(18px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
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
        "fade-up": "fade-up 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both",
        "fade-in": "fade-in 0.25s ease-out both",
        "scale-in": "scale-in 0.24s cubic-bezier(0.2, 0.7, 0.2, 1) both",
        "slide-in-right": "slide-in-right 0.32s cubic-bezier(0.2, 0.7, 0.2, 1) both",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [],
};
