import { defineConfig } from "@pandacss/dev";

export default defineConfig({
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda"],
  preflight: true,
  include: ["./client/**/*.{ts,tsx}"],
  exclude: [],
  outdir: "styled-system",
  theme: {
    extend: {
      tokens: {
        colors: {
          ink: { value: "#202124" },
          muted: { value: "#65686f" },
          line: { value: "#dedfe3" },
          canvas: { value: "#f5f5f3" },
          surface: { value: "#ffffff" },
          focus: { value: "#3454d1" },
        },
        fonts: { body: { value: "Inter, system-ui, sans-serif" } },
        radii: { panel: { value: "14px" } },
        shadows: {
          panel: {
            value: "0 1px 3px rgba(0,0,0,.06), 0 10px 30px rgba(0,0,0,.04)",
          },
        },
      },
    },
  },
  globalCss: {
    "html, body, #root": { minHeight: "100%" },
    body: { margin: "0", bg: "canvas", color: "ink", fontFamily: "body" },
    "*:focus-visible": {
      outline: "3px solid token(colors.focus)",
      outlineOffset: "2px",
    },
    "button, input, textarea": { font: "inherit" },
    "@media (prefers-reduced-motion: reduce)": {
      "*": {
        scrollBehavior: "auto!",
        transitionDuration: "0.01ms!",
        animationDuration: "0.01ms!",
      },
    },
  },
});
