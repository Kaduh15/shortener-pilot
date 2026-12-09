import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Com VITE_API_BASE_URL vazio, o front usa /api e o dev server encaminha
      // para a API local. Em produção, mantenha a mesma origem e um proxy
      // reverso de /api para a API (veja .env.example e README).
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
