// 앱에 나오는 글자를 모은다: index.html(주석 빼고)과 js 의 문자열(주석 빼고), css 의 content. make-font.py 와 flow.mjs 가 같이 쓴다
//   home = 첫 화면(홈)에 나오는 글자와, 한글이 아닌 글자 모두(금액이 바뀌고, 영문·숫자·기호끼리는 자간이 이어진다) · rest = 나머지
//   node _ref/tools/font-chars.mjs   모은 글자를 JSON 으로 찍는다
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ts = createRequire(import.meta.url)('typescript');
const ROOT = resolve(fileURLToPath(import.meta.url), '../../..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const files = (dir, end) => readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(end)).map((f) => join(dir, f));

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (html) => html.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]\w*));/gi, (all, hex, dec, name) => {
  if (hex || dec) return String.fromCodePoint(hex ? parseInt(hex, 16) : +dec);
  if (!NAMED[name]) throw new Error(`${all} 는 글자를 그대로 적거나 font-chars.mjs 의 NAMED 에 더할 것`);
  return NAMED[name];
});

function strings(path) { // js 의 따옴표 · 백틱 · 정규식 안의 글
  let out = '';
  (function walk(node) {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) || ts.isRegularExpressionLiteral(node)) out += node.text;
    ts.forEachChild(node, walk);
  })(ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest));
  return out;
}

export function fontChars() {
  // .han 은 Pretendard 에 없는 글자라 다른 글꼴로 그린다(css/base.css)
  const page = decode(read('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<span class="han">.*?<\/span>/g, ''));
  const first = page.slice(page.indexOf('data-screen="home"')).split('data-screen=')[1];
  const text = [
    page,
    ...files('js', '.js').map(strings),
    ...files('css', '.css').flatMap((f) => [...read(f).matchAll(/content:\s*"([^"]*)"/g)].map((m) => m[1])),
    // 사용자가 치는 글자: 영문·숫자·기호와, 한글을 치는 동안 잠깐 보이는 낱자(ㄱ, ㅏ)
    String.fromCharCode(...Array.from({ length: 95 }, (_, i) => 0x20 + i), ...Array.from({ length: 51 }, (_, i) => 0x3131 + i)),
  ].join('');
  const all = [...new Set(text)].filter((c) => c >= ' ' && c !== '\ufeff').sort(); // ufeff 는 csv 파일 맨 앞의 표시(js/flows.js)
  const home = all.filter((c) => !/[ㄱ-ㅣ가-힣]/.test(c) || first.includes(c));
  return { home: home.join(''), rest: all.filter((c) => !home.includes(c)).join('') };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.stdout.write(JSON.stringify(fontChars()));
