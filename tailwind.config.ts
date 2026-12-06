import type { Config } from "tailwindcss";

/**
 * 손그림 톤 팔레트: 따뜻한 종이색 바탕, 갈색 잉크와 가는 갈색 선, 귤색·잎색 포인트.
 * 일러스트(src/components/characters.tsx)도 같은 값을 쓴다.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#5E4533",
          soft: "#7A604D",
          faint: "#937D69",
        },
        line: "#7A5A43",
        paper: {
          DEFAULT: "#FCF5EE",
          card: "#FFFCF8",
          line: "#E9DACA",
          deep: "#F6EBDF",
        },
        tangerine: {
          DEFAULT: "#EBA25A",
          soft: "#FBE8D3",
          deep: "#B4632B",
        },
        leaf: {
          DEFAULT: "#9DB38A",
          soft: "#E7EEDD",
        },
        sky: {
          DEFAULT: "#CFE1EE",
          soft: "#E9F1F7",
        },
      },
      fontFamily: {
        sans: ["Gowun Dodum", "Apple SD Gothic Neo", "Malgun Gothic", "system-ui", "sans-serif"],
        hand: ["Gaegu", "Gowun Dodum", "Apple SD Gothic Neo", "sans-serif"],
      },
      borderRadius: {
        // 손으로 그린 듯 살짝 일그러진 모서리
        sketch: "22px 18px 24px 16px / 16px 24px 18px 22px",
        "sketch-sm": "14px 11px 15px 10px / 10px 15px 11px 14px",
      },
    },
  },
  plugins: [],
};

export default config;
