// 원본 assets·js 를 Next 의 public 으로 복사한다 (public/assets·public/js 는 생성물, 직접 고치지 않는다)
const { cpSync, mkdirSync, rmSync } = require('node:fs');
const { resolve } = require('node:path');

const root = resolve(__dirname, '..');
mkdirSync(resolve(root, 'public'), { recursive: true });
for (const directory of ['assets', 'js']) {
  rmSync(resolve(root, 'public', directory), { recursive: true, force: true });
  cpSync(resolve(root, directory), resolve(root, 'public', directory), { recursive: true });
}
// 360·393·440 나란히 보는 미리보기 (/preview.html)
cpSync(resolve(root, 'preview.html'), resolve(root, 'public', 'preview.html'));
