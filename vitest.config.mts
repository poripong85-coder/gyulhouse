import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["src/**/*.test.ts"],
    env: {
      // 셸에 운영 DB 주소가 있어도 테스트가 거기에 쓰지 않도록 늘 덮어쓴다
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
      LOCAL_DB_DIR: "memory://",
    },
  },
});
