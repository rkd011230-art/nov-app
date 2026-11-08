import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nov",
    short_name: "Nov",
    description: "초보자를 위한 AI 로보어드바이저 투자 앱 프로토타입",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "fullscreen",
    orientation: "portrait",
    background_color: "#f3f4f6",
    theme_color: "#ccd9e6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
