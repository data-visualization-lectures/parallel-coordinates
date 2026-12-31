# Parallel Coordinates

dataviz.jp のパラレルコーディネイトチャート。

## Identity

| 項目 | 値 |
|---|---|
| `appName` / `chartType` | `parallel-coordinates` |
| 公開ホスト | https://parallel-coordinates.dataviz.jp |
| プロジェクト保存 | `dataviz-tool-header` の `setProjectConfig` / `?projectId=` |
| 作成画面の公開 | ヘッダーのシェア（読込・保存の右）。`setShareConfig` / `shareProject()`。チャート領域には置かない |
| シェアテーブル | `parallel_coordinates_shares` |
| publish 関数 | `publish-parallel-coordinates-share`（ソースは `_app_core/supabase/functions/`。このリポジトリには置かない） |
| 公開 URL | `/share.html?id=` |
| OG 関数 | `og-parallel-coordinates-share` |
| OG バケット | `parallel-coordinates-og-images`（保存済みの画像を読むだけ。新しい画像は作らない） |
| 公開操作 | 編集画面と `share.html` の `#dvz-controls`（軸スケール / ブラシ Reset） |

新しい書き込みは保存済みプロジェクト必須 → Edge Function → `source_project_id` 単位の upsert。クライアントから `parallel_coordinates_shares` へ直接 INSERT しない。既存の `share.html?id=` と OG URL は読み取りのまま残す。

シェアの発行（`js/app.js` の `publishShareFromProject`）は、外部の共通クライアント `DVZSharePublish`（`https://id.data-viz-lectures.com/lib/dvz-share-publish.v1.js`、ソースは `dataviz-app/public/lib/`）を呼ぶ。関数への `fetch`、30 秒の上限、エラーコードごとの日本語・英語の文言は共通クライアントが持つ。このリポジトリにコピーは置かない。`index.html` が `defer` で読み込み（`share.html` では読まない）、読み込めなかったときはシェアを送らずに、読み込み直しを促す文言を出す。`js/app.js` を変えたら、`index.html` の `js/app.js?v=` を上げる（GitHub Pages は10分キャッシュするので、`index.html` と `app.js` の組み合わせをそろえるため）。

本番への migration / function deploy は、対象・コマンド・ロールバックを出して承認を得てから行う。publish 関数は `_app_core` からデプロイする（`_app_core/supabase/README.md`）。このリポジトリからデプロイするのは OG 関数（`supabase/functions/og-parallel-coordinates-share/`）だけ。

## ローカル確認

```bash
python3 -m http.server 8000
```

- `http://127.0.0.1:8000/?auth_debug=1`
- `http://127.0.0.1:8000/share.html?id=<share-id>`
