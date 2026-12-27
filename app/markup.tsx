"use client";

// 화면 마크업을 문서에 한 번만 싣는다.
// 서버 컴포넌트(page.tsx)에서 바로 그리면 Next 가 하이드레이션에 쓰려고 같은 글을 문서 끝에 한 벌 더 붙인다(압축해도 약 80KB, 문서의 4할).
// 여기서는 빌드할 때만 index.html 을 읽고, 브라우저에서는 이미 문서에 있는 것을 그대로 둔다.
import { readPage } from "./read-page";

const ID = "nov-page";
// React 는 처음부터 다시 그릴 때만(확장 프로그램이 문서를 바꿔 놓은 때 따위) 이 값을 읽는다. 그때는 지금 문서에 있는 것을 준다
const shown = { get __html() { return document.getElementById(ID)?.innerHTML ?? ""; } };

export default function Markup() {
  const page = typeof window === "undefined" ? { __html: readPage() } : shown;
  return <div id={ID} style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={page} />;
}
