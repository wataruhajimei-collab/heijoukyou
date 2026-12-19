# 平城京エイリアン (Heijokyo Alien)

1979年の名作アクションゲームの仕組みを再現し、絵と音を新たに描き起こしたオマージュWebゲームです。  
ビルドツール不要の純粋な HTML / CSS / ES Modules 構成になっており、PC・スマートフォンのどちらでも遊べます。

## ファイル構成

```text
.
├── index.html                 # エントリーポイント
├── manifest.webmanifest       # Webアプリマニフェスト
├── assets/
│   └── icon.svg               # ドット絵アイコン（ファビコン兼用）
├── css/
│   └── style.css              # PC・スマホ両対応レイアウト
└── js/
    ├── config.js              # 定数・難易度テーブル・共通ユーティリティ
    ├── maze.js                # 迷路生成・通行判定
    ├── audio.js               # Web Audio API 効果音エンジン
    ├── sprites.js             # ドット絵スプライト定義
    ├── renderer.js            # Canvas 2D 描画処理
    ├── game.js                # ゲーム進行・移動・穴掘り・エイリアンAI
    ├── input.js               # スワイプ・ボタン長押し・キーボード入力
    └── main.js                # UI接続とメインループ
```

## 操作方法

- **スマートフォン / タブレット**
  - 画面のどこでもスワイプして移動（交差点手前の先行入力・斜めスワイプ対応）
  - 「掘る」「埋める」ボタンを長押しで穴掘り・穴埋め
- **PC（キーボード）**
  - `↑↓←→` または `WASD`：移動（長押しで次の交差点まで先行入力を維持）
  - `Z` / `J`：穴を掘る（長押し）
  - `X` / `K`：穴を埋める（長押し）
  - `P`：一時停止
  - `M`：音のオン／オフ
  - `Esc`：あそびかたを閉じる／一時停止
  - `Enter` / `Space`：タイトル・ゲームオーバー画面から開始

## ローカルで起動する

ES Modules を使用しているため、`index.html` を直接ダブルクリックするのではなく、ローカルサーバー経由で開きます。

Windows PowerShell で以下を実行します（Node.js や Python は不要です）：

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

起動後、ブラウザで `http://localhost:8080/` を開いてください。

## Cloudflare Pages で公開する（GitHub 連携）

1. このフォルダを GitHub リポジトリへ push します（ブランチ名 `main`）。
2. Cloudflare ダッシュボードで **Workers & Pages → 作成 → Pages → Git に接続** を選択します。
3. 作成した GitHub リポジトリを選び、ビルド設定を以下のようにします。
   - **フレームワーク プリセット**：`なし`
   - **ビルドコマンド**：空欄
   - **ビルド出力ディレクトリ**：`/`（空欄または `.`）
4. **保存してデプロイ** を押すと公開されます。以降は `main` へ push するたびに自動更新されます。
