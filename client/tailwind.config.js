/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        void: "#05070a",
        panel: "#0b120e",
        panel2: "#0f1713",
        line: "#22322a",
        ink: "#93a69b",
        inkdim: "#5c6b62",
        paper: "#eef3ec",
        human: { DEFAULT: "#5ad1ff", light: "#c9edff", dim: "#1c3a44" },
        alien: { DEFAULT: "#a6ff3f", light: "#d9a8ff", dim: "#2a3a17" },
        blood: "#ff5d63",
        amber: "#ffbd5c",
      },
      fontFamily: {
        mono: ["'IBM Plex Mono'", "monospace"],
        sans: ["'IBM Plex Sans'", "sans-serif"],
      },
      keyframes: {
        blink: { "50%": { opacity: 0 } },
        scan: { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(100%)" } },
        glitch: {
          "0%,100%": { transform: "translate(0,0)" },
          "20%": { transform: "translate(-1px,1px)" },
          "40%": { transform: "translate(1px,-1px)" },
          "60%": { transform: "translate(-1px,-1px)" },
          "80%": { transform: "translate(1px,1px)" },
        },
      },
      animation: {
        blink: "blink 1s steps(1) infinite",
        scan: "scan 6s linear infinite",
        glitch: "glitch 0.25s steps(2) 3",
      },
    },
  },
  plugins: [],
};
