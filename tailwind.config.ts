import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: [
    "variant",
    [
      '@media (prefers-color-scheme: dark) { &:where(:root:not(:has(> head > meta[name="color-scheme"][content="light"])), :root:not(:has(> head > meta[name="color-scheme"][content="light"])) *) }',
      '&:where(:root:has(> head > meta[name="color-scheme"][content="dark"]), :root:has(> head > meta[name="color-scheme"][content="dark"]) *)',
    ],
  ],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        vermilion: {
          DEFAULT: "#C53D43",
          light: "#E8686D",
          dark: "#9E2F34",
        },
        cream: "#FBF7F0",
        gold: "#C9A959",
        "slate-warm": "#334155",
      },
    },
  },
  plugins: [],
};

export default config;
