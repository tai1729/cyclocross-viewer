# AJOCC LapTime Viewer

AJOCCシクロクロスのレース結果・ラップタイムを、選手・順位・周回差・ペースなどから分析するWebアプリです。

- Production: https://ajocc-laptime-viewer.vercel.app/
- 公開日: 2026-09-12

## 仕組み

データの収集はこのリポジトリでは行いません。別リポジトリ [cyclocross-data-collector](https://github.com/tai1729/cyclocross-data-collector) が `data.cyclocross.jp` から収集したJSONを、GitHub Raw経由で読み込んで表示します。

```
data.cyclocross.jp → collector (GitHub Actions) → JSON (GitHub Raw) → このviewer (Vercel)
```

詳しい構成は [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) を参照してください。

## 開発

```bash
npm ci            # 依存関係のインストール
npm run dev       # http://localhost:3000 で開発サーバー起動
npm test          # テスト
npx tsc --noEmit  # 型チェック
npm run lint      # Lint
npm run build     # 本番ビルド
```

## ドキュメント

| ファイル | 内容 |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 全体像・データの流れ・主要ファイル |
| [docs/PRODUCT.md](docs/PRODUCT.md) | 製品仕様 |
| [docs/DESIGN.md](docs/DESIGN.md) | 機能ごとの設計記録 |
| [docs/history/](docs/history/) | 過去の設計・レビュー資料 |
| [AGENTS.md](AGENTS.md) | 開発ルール（AIエージェント向け） |
