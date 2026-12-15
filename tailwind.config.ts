import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: "var(--card)",
        "card-foreground": "var(--card-foreground)",
        popover: "var(--popover)",
        "popover-foreground": "var(--popover-foreground)",
        primary: "var(--primary)",
        "primary-foreground": "var(--primary-foreground)",
        secondary: "var(--secondary)",
        "secondary-foreground": "var(--secondary-foreground)",
        muted: "var(--muted)",
        "muted-foreground": "var(--muted-foreground)",
        accent: "var(--accent)",
        "accent-foreground": "var(--accent-foreground)",
        destructive: "var(--destructive)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        steel: "var(--steel)",
        "steel-deep": "var(--steel-deep)",
        mist: "var(--mist)",
        brand: "var(--brand)",
        "brand-deep": "var(--brand-deep)",
        "brand-soft": "var(--brand-soft)",
        /* Public redesign palette (admin keeps brand/steel above) */
        navy: "var(--navy)",
        "steel-blue": "var(--steel-blue)",
        charcoal: "var(--charcoal)",
        mist2: "var(--mist2)",
        /* TBTech Industrial Green — CTAs / on-dark / on-light (public site) */
        "tb-accent": "var(--tb-accent)",
        "tb-accent-hover": "var(--tb-accent-hover)",
        "tb-accent-bright": "var(--tb-accent-bright)",
        "tb-accent-deep": "var(--tb-accent-deep)",
      },
      fontFamily: {
        sans: ["var(--font-be-vietnam)", "Be Vietnam Pro", "sans-serif"],
        display: ["var(--font-be-vietnam)", "Be Vietnam Pro", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
} satisfies Config;
