import type { Metadata, Viewport } from "next";
import "../css/base.css";
import "../css/home.css";
import "../css/list.css";
import "../css/detail.css";
import "../css/news.css";
import "../css/watch.css";
import "../css/briefing.css";
import "../css/ai.css";
import "../css/ai-chat.css";
import "../css/insider.css";
import "../css/tabbar.css";
import "../css/sub.css";

export const metadata: Metadata = {
  title: "Nov",
  description: "초보자를 위한 AI 로보어드바이저 투자 앱 프로토타입",
  applicationName: "Nov",
  appleWebApp: {
    capable: true,
    title: "Nov",
    // 화면이 밝아서 흰 글자(black-translucent) 대신 검은 글자 상태바를 쓴다.
    // 이때 폰 상태바는 화면 밖 위에 놓이므로 css/base.css 의 standalone 규칙이 디자인의 상태바 자리를 접는다.
    statusBarStyle: "default",
  },
  other: { "apple-mobile-web-app-capable": "yes" },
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
