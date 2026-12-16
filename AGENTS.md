# 開発ガイド

公開アプリは index.html（生成物）。直接編集せず src/ を修正し、`node scripts/build.mjs` で再生成する。`node scripts/build.mjs --check` で一致確認。ビルドは依存パッケージ不要。HTML内に結合するため既存のオフライン動作を維持する。

## 修正箇所

- `src/js/physics.js` — 線量・スペクトル・MC輸送
- `src/js/detector-response.js` — a-Se/CsI検出器応答
- `src/js/primary.js` — 解析的一次線
- `src/js/image-metrics.js` — ROI/CNR・量子ノイズ・MTF
- `src/js/simulation-ui.js` — 結果描画・計算実行
- `src/js/phantom-ui.js` — 積層ファントム・信号
- `src/js/roi-ui.js` — ROI操作・CSV
- `src/js/settings.js` — 設定保存・患者入射線量UI
- `src/js/fpd-ui.js` — FPDデータベース・線量推定UI
- `src/js/update.js` — PWA更新
- `src/js/machine-data.js` — 実機測定データ管理

- `src/page.html`: 画面構造・バージョン
- `src/styles.css`: 外観
- `fpd-database.json`: FPD資料データ
- `sw.js`: オフラインキャッシュ

JSは既存の共有スコープと実行順を維持。物理係数・計算式・localStorageキーを構造整理だけで変更しない。機能変更時は版番号を更新し、数値回帰とブラウザ操作を検証する。実測データや患者情報をコミットしない。
