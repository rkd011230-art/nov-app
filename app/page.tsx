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
      <Script src="/js/common.js" strategy="afterInteractive" />
      <Script src="/js/app.js" strategy="afterInteractive" />
      <Script src="/js/flows.js" strategy="afterInteractive" />
    </>
  );
}
