import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tododo",
    short_name: "Tododo",
    description: "Danh sách việc cần làm tối giản",
    lang: "vi",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f8f5",
    theme_color: "#f5f8f5",
    // đổi ?v khi thay icon: trình duyệt giữ cache theo URL, app đã cài không tự tải lại
    // desktop uses the transparent ones; phones mask the icon, so that one keeps a solid background
    icons: [
      { src: "/icon-192.png?v=3", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png?v=3", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png?v=3", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
