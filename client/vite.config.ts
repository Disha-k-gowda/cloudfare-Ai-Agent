import { defineConfig } from "vite";

export default defineConfig({
  server: {
    fs: {
      allow: [".."],
    },
    proxy: {
      "/agents": {
        target: "http://localhost:8787",
        changeOrigin: true,
        ws: true,
      },
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
