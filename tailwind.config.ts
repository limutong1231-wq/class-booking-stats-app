import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#090b0f", panel: "#12161d", lime: "#c7ff4a" } } },
  plugins: [],
} satisfies Config;
