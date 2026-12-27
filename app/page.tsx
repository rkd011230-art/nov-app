import { readFileSync } from "node:fs";
import { join } from "node:path";
import Script from "next/script";

export const dynamic = "force-static";

export default function Home() {
  // 루트 index.html 이 화면 마크업의 원본이다. 여기서는 body 만 그대로 그린다.
  const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
  // 홈이 아닌 화면의 그림은 모두 '보일 때 받기'로 바꾼다. 안 그러면 안 보이는 그림 150장이 첫 화면을 막는 CSS 와 함께 내려와, 느린 통신에서 첫 그림이 5초 뒤에 나온다.
  // 나머지는 첫 화면이 뜬 뒤 js/app.js 의 startRest 가 받아 둔다. index.html 에 그림을 새로 넣을 때 따로 적을 것은 없다(홈의 크고 안 보이는 그림에만 loading="lazy" 를 직접 적는다)
  const body = html.split("<body>")[1].split('<script src="js/common.js"></script>')[0];
  const rest = body.indexOf('data-screen="list"'); // 홈 바로 다음 화면
  const page = body.slice(0, rest) + body.slice(rest).replace(/<img(?![^>]*\sloading=)/g, '<img loading="lazy"');

  return (
    <>
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: page }} />
      {/* async={false}: 적힌 순서대로 실행한다. 빼면 먼저 받은 파일부터 돌아서, 통신이 느릴 때 앞 파일을 못 찾고 멈춘다 */}
      <Script src="/js/common.js" strategy="afterInteractive" async={false} />
      <Script src="/js/app.js" strategy="afterInteractive" async={false} />
      <Script src="/js/products.js" strategy="afterInteractive" async={false} />
      <Script src="/js/flows.js" strategy="afterInteractive" async={false} />
      <Script src="/js/market.js" strategy="afterInteractive" async={false} />
    </>
  );
}
