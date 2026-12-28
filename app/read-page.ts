// 루트 index.html 이 화면 마크업의 원본이다. 여기서는 body 만 꺼내 문서에 실을 모양으로 만든다. 빌드할 때 서버에서만 돈다(markup.tsx)
export function readPage() {
  const { readFileSync } = process.getBuiltinModule("node:fs"); // import 로 적으면 브라우저 묶음에도 들어가 빌드가 멈춘다
  const read = (path: string) => readFileSync(`${process.cwd()}/${path}`, "utf8");
  const html = read("index.html");
  // 주석과, 태그와 태그 사이의 들여쓰기는 보내지 않는다(그림은 문서를 다 받은 뒤에 오므로 문서가 작을수록 빨리 찬다). 글이 든 줄과 빈칸 하나의 뜻은 그대로다
  const body = html.split("<body>")[1].split('<script src="js/common.js"></script>')[0]
    .replace(/<!--[\s\S]*?-->/g, "").replace(/>\s*\n\s*</g, ">\n<");
  // 홈이 아닌 화면의 그림은 모두 '보일 때 받기'로 바꾼다. 안 그러면 안 보이는 그림 150장이 한꺼번에 내려와, 느린 통신에서 첫 그림이 늦는다.
  // 나머지는 첫 화면이 뜬 뒤 js/app.js 의 startRest 가 받아 둔다. index.html 에 그림을 새로 넣을 때 따로 적을 것은 없다(홈의 크고 안 보이는 그림에만 loading="lazy" 를 직접 적는다)
  const rest = body.indexOf('data-screen="list"'); // 홈 바로 다음 화면
  // 드문 글자의 글꼴 규칙은 첫 화면에 쓰지 않으므로 맨 뒤에 싣는다. page.tsx 에서 부르면 문서 머리에 들어가 첫 그림이 늦고, 문서 끝에 한 벌이 더 붙는다
  const rare = read("css/font-rare.css").replace(/\/\*[\s\S]*?\*\/\s*/g, "").replace(/([:;{,]) | (?=[}])/g, "$1");
  return body.slice(0, rest) + body.slice(rest).replace(/<img(?![^>]*\sloading=)/g, '<img loading="lazy"') + `<style>${rare}</style>`;
}
