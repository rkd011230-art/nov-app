import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Nov",
  description: "초보자를 위한 AI 로보어드바이저 투자 앱 프로토타입",
  applicationName: "Nov",
  // appleWebApp 을 쓰지 않고 따로 적는다: 쓰면 Next 가 상태바 태그(apple-mobile-web-app-status-bar-style)도 넣고, 스크립트로 고쳐도 하나 더 붙인다.
  // 그 태그는 아이폰마다 달라야 해서 index.html 첫 스크립트가 넣는다
  other: { "apple-mobile-web-app-capable": "yes", "mobile-web-app-capable": "yes", "apple-mobile-web-app-title": "Nov" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ccd9e6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
