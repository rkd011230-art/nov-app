import Script from "next/script";
import Markup from "./markup";
// CSS 를 layout.tsx 에서 부르면 Next 가 오류 화면 몫으로 문서에 한 벌을 더 넣는다(README '그림 받는 순서')
import "../css/font.css"; // 드문 글자의 font-rare.css 는 read-page.ts 가 문서 맨 뒤에 싣는다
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

export const dynamic = "force-static";

export default function Home() {
  return (
    <>
      <Markup />
      {/* async={false}: 적힌 순서대로 실행한다. 빼면 먼저 받은 파일부터 돌아서, 통신이 느릴 때 앞 파일을 못 찾고 멈춘다 */}
      <Script src="/js/common.js" strategy="afterInteractive" async={false} />
      <Script src="/js/app.js" strategy="afterInteractive" async={false} />
      <Script src="/js/products.js" strategy="afterInteractive" async={false} />
      <Script src="/js/flows.js" strategy="afterInteractive" async={false} />
      <Script src="/js/market.js" strategy="afterInteractive" async={false} />
      <Script src="/js/briefing.js" strategy="afterInteractive" async={false} />
    </>
  );
}
