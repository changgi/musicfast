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
        ink: {
          DEFAULT: "#0c0b10",
          900: "#0c0b10",
          800: "#15131d",
          700: "#1d1a29",
          600: "#272235",
          line: "#2d283c",
        },
        paper: {
          DEFAULT: "#f2eee4",
          dim: "#c9c4b7",
          muted: "#8f8a9e",
        },
        amber: {
          DEFAULT: "#e8a33d",
          soft: "#f2c274",
          deep: "#b8741a",
        },
        moss: {
          DEFAULT: "#6fbf8f",
          deep: "#3f8f63",
        },
        ember: {
          DEFAULT: "#e0644a",
        },
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "Apple SD Gothic Neo",
          "Noto Sans KR",
          "Malgun Gothic",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        display: [
          "Georgia",
          "Times New Roman",
          "AppleMyungjo",
          "Nanum Myeongjo",
          "serif",
        ],
      },
      maxWidth: {
        shell: "1120px",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s ease both",
      },
    },
  },
  plugins: [],
} satisfies Config;
