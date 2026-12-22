import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  worker: {
    format: "es",
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["src/tests/unit/**/*.test.ts", "src/tests/unit/**/*.test.tsx"],
  },
});
