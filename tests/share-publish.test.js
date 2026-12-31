const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('新しいシェア書き込みは共通クライアント経由で publish Edge Function へ送る', () => {
  const app = read('js/app.js');
  const migration = read('supabase/migrations/20260813_add_source_project_id_to_parallel_coordinates_shares.sql');

  // The request itself is made by the shared client (window.DVZSharePublish).
  assert.match(app, /client\.publish\(\{/);
  assert.match(app, /functionName: "publish-parallel-coordinates-share"/);
  assert.match(app, /lang: isJa \? "ja" : "en"/);
  assert.match(app, /share_lib_unavailable/);
  assert.doesNotMatch(app, /functions\/v1/);
  assert.doesNotMatch(app, /X-Dataviz-Authorization/);
  assert.doesNotMatch(app, /getDatavizAccessToken/);
  assert.match(app, /shareRequiresSavedProject/);
  assert.match(app, /setShareConfig/);
  assert.match(app, /shareProject/);
  assert.doesNotMatch(app, /from\("parallel_coordinates_shares"\)/);
  assert.doesNotMatch(app, /prompt\(i18n\.shareTitle/);
  assert.doesNotMatch(app, /shareToWeb/);
  assert.match(migration, /ADD COLUMN IF NOT EXISTS source_project_id/);
});

test('作成画面の公開ボタンはヘッダーにありチャート領域にはない', () => {
  const app = read('js/app.js');
  const index = read('index.html');
  const css = read('css/style.css');

  assert.match(app, /setShareConfig/);
  assert.match(app, /shareProject/);
  assert.match(app, /function requestShare/);
  assert.match(app, /header\.shareProject/);
  assert.doesNotMatch(index, /id=["']share-btn["']/);
  assert.doesNotMatch(index, /share-section/);
  assert.doesNotMatch(css, /\.share-section/);
});

test('編集画面とシェアページは同じ公開操作 #dvz-controls を持つ', () => {
  const index = read('index.html');
  const shareHtml = read('share.html');
  const css = read('css/style.css');

  assert.match(index, /id=["']dvz-controls["']/);
  assert.match(index, /id=["']scale-mode["']/);
  assert.match(index, /id=["']reset-btn["']/);
  assert.match(shareHtml, /id=["']dvz-controls["']/);
  assert.match(shareHtml, /id=["']scale-mode["']/);
  assert.match(shareHtml, /id=["']reset-btn["']/);
  assert.doesNotMatch(index, /id=["']controls["']/);
  assert.doesNotMatch(shareHtml, /id=["']controls["']/);
  assert.match(css, /#dvz-controls/);
});

test('共有ライブラリはバージョン付き ID ホストを使う', () => {
  const index = read('index.html');
  const shareHtml = read('share.html');

  assert.match(index, /id\.data-viz-lectures\.com\/lib\/supabase\.v1\.js/);
  assert.match(index, /id\.data-viz-lectures\.com\/lib\/dataviz-auth-client\.v1\.js/);
  assert.match(index, /id\.data-viz-lectures\.com\/lib\/settings-compat\.v1\.js/);
  assert.match(index, /id\.data-viz-lectures\.com\/lib\/dataviz-tool-header\.v1\.js/);
  assert.match(shareHtml, /id\.data-viz-lectures\.com\/lib\/supabase\.v1\.js/);
  assert.match(shareHtml, /id\.data-viz-lectures\.com\/lib\/settings-compat\.v1\.js/);
  assert.doesNotMatch(index, /app\.dataviz\.jp\/lib\//);
  assert.doesNotMatch(shareHtml, /app\.dataviz\.jp\/lib\//);
});

test('projectId 復元は data_url より優先する', () => {
  const app = read('js/app.js');
  assert.match(app, /params\.get\("projectId"\)/);
  assert.match(app, /else if \(dataUrl\)/);
});

test('シェアモーダルの URL は share.html であり OG 関数ではない', () => {
  const app = read('js/app.js');

  assert.match(app, /shareUrl:\s*buildPublicSharePageUrl\(shareId\)/);
  assert.match(app, /share\.html\?id=/);
  assert.doesNotMatch(app, /shareUrl:\s*buildOgShareUrl/);
  assert.doesNotMatch(app, /og-parallel-coordinates-share\?id=/);
});

test('作成画面はシェアの後に OG 画像を作らず、アップロードもしない', () => {
  const app = read('js/app.js');

  assert.doesNotMatch(app, /afterPublish/);
  assert.doesNotMatch(app, /og-images/);
  assert.doesNotMatch(app, /\.upload\(/);
});

test('既存シェアの読み取り経路は残す', () => {
  const shareHtml = read('share.html');
  const ogFunction = read('supabase/functions/og-parallel-coordinates-share/index.ts');

  // 共有テーブルは公開キーでは読めないので、id の1件を返す関数を通す
  const lookup = /\.rpc\("get_public_share", \{ p_table: "parallel_coordinates_shares", p_id: \w+ \}\)/;
  assert.match(shareHtml, lookup);
  assert.match(ogFunction, lookup);
  assert.match(ogFunction, /share\.html\?id=/);
});

test('編集画面だけが共通クライアントを defer で読み込み、app.js は版番号付きで読む', () => {
  const index = read('index.html');
  const shareHtml = read('share.html');
  const clientTag = '<script src="https://id.data-viz-lectures.com/lib/dvz-share-publish.v1.js" defer></script>';

  assert.equal(index.split('dvz-share-publish').length - 1, 1, 'named once');
  assert.ok(index.includes(clientTag));
  // Before js/app.js, which is not deferred: the client still runs before DOMContentLoaded.
  assert.ok(index.indexOf(clientTag) < index.indexOf('<script src="js/app.js'));
  assert.match(index, /<script src="js\/app\.js\?v=\w+"><\/script>/);
  assert.equal(shareHtml.includes('dvz-share-publish'), false);
});
