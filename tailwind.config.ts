import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./store/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#f7f4ec",
        gold: "#a8843f",
        // 把原来的亮靛蓝整体替换为沉稳的藏青（学术气质），组件无需逐个改
        indigo: {
          50: "#eef1f6",
          100: "#dde3ee",
          200: "#c4cedf",
          300: "#9dadc8",
          400: "#7287a9",
          500: "#506488",
          600: "#3a4d70",
          700: "#2f3e5a",
          800: "#28344b",
          900: "#222c40",
          950: "#161d2c",
        },
      },
      fontFamily: {
        serif: [
          "Georgia",
          '"Songti SC"',
          '"Source Han Serif SC"',
          '"Noto Serif SC"',
          "STSong",
          '"SimSun"',
          "serif",
        ],
      },
    },
  },
  plugins: [],
};
export default config;
