import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        // O bundle do app passa de 1 MB
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: "Casal Finanças",
        short_name: "Finanças",
        description: "Controle financeiro para casais",
        start_url: "/",
        display: "standalone",
        background_color: "#eef3fb",
        theme_color: "#0b1f4b",
        lang: "pt-BR",
        scope: "/",
        icons: [
          { src: "/icon-v2-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-v2-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-v2-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "/icon-v2.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
      },
    }),
  ],
});
