import { readFileSync } from "node:fs";
import { join } from "node:path";
import Script from "next/script";

export const dynamic = "force-static";

export default function Home() {
  // 루트 index.html 이 화면 마크업의 원본이다. 여기서는 body 만 그대로 그린다.
  const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
  const body = html.split("<body>")[1].split('<script src="js/common.js"></script>')[0];

  return (
    <>
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: body }} />
      {/* async={false}: 적힌 순서대로 실행한다. 빼면 먼저 받은 파일부터 돌아서, 통신이 느릴 때 앞 파일을 못 찾고 멈춘다 */}
      <Script src="/js/common.js" strategy="afterInteractive" async={false} />
      <Script src="/js/app.js" strategy="afterInteractive" async={false} />
      <Script src="/js/products.js" strategy="afterInteractive" async={false} />
      <Script src="/js/flows.js" strategy="afterInteractive" async={false} />
      <Script src="/js/market.js" strategy="afterInteractive" async={false} />
    </>
  );
}
