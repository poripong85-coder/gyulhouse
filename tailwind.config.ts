import type { Config } from "tailwindcss";

/**
 * 팔레트: 파스텔 배경 + 오프화이트 면 + 토프 외곽선 + 진갈색 얼굴.
 * 일러스트(src/components/characters.tsx)도 같은 값을 쓴다.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#2A2620",
          soft: "#6B5F51",
          faint: "#8C7E6C",
        },
        face: "#3F362D",
        paper: {
          DEFAULT: "#FBF7F0",
          card: "#FFFCF5",
          line: "#E9DFD0",
        },
        taupe: {
          DEFAULT: "#9E8A70",
          light: "#C8B8A5",
          dark: "#7E6B54",
        },
        pastel: {
          cream: "#F7EBDB",
          sage: "#E1EBD4",
          sky: "#DCEAF3",
        },
        tangerine: {
          DEFAULT: "#EDA35C",
          soft: "#FCEBD7",
        },
        peach: {
          DEFAULT: "#E4B89E",
          soft: "#F6E4D8",
          deep: "#A2654A",
        },
      },
      fontFamily: {
        sans: [
          "Pretendard Variable",
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "Apple SD Gothic Neo",
          "Malgun Gothic",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
