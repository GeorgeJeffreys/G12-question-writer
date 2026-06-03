import type { Config } from "tailwindcss";

// Design tokens from the Claude Design handoff (wf.css). Light theme only —
// the prototype's dark/density toggles were host chrome, not app features.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        wf: {
          bg: "#ffffff",
          surface: "#ffffff",
          surface2: "#f6f6f7",
          surface3: "#efeff1",
          navbg: "#fbfbfc",
          border: "#e7e7ea",
          border2: "#d8d8dc",
          text: "#1b1b1f",
          text2: "#5c5c64",
          text3: "#8c8c95",
          accent: "#4f46e5",
          accentfg: "#ffffff",
          accentweak: "#edecfb",
          canvas: "#f0eee9",
        },
      },
      borderRadius: {
        wf: "8px",
        "wf-sm": "6px",
      },
      fontFamily: {
        sans: ["Public Sans", "system-ui", "-apple-system", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SF Mono", "monospace"],
      },
      fontSize: {
        // key sizes from the design's type scale
        "wf-xs": ["11px", "1.45"],
        "wf-sm": ["12.5px", "1.45"],
        "wf-base": ["13px", "1.45"],
        "wf-md": ["13.5px", "1.45"],
        "wf-lg": ["14px", "1.45"],
        "wf-title": ["17px", "1.3"],
        "wf-num": ["26px", "1.1"],
      },
    },
  },
  plugins: [],
};

export default config;
