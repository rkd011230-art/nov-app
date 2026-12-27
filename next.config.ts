import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    // CSS 를 따로 받지 않고 문서의 <style> 로 넣는다. 배포본은 그림과 js 를 CSS 보다 먼저 보낼 때가 있어서, 느린 통신에서 첫 그림이 그만큼 늦었다
    inlineCss: true,
  },
};

export default nextConfig;
