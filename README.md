# Swarm Tower Defense

大量の敵の群れを砲台で迎撃する、パソコンのブラウザ向けタワーディフェンスゲームです。スマートフォンとタブレットは対象外です。

公開サイト: https://katsu1101.github.io/SwarmTowerDefense/

## ローカルで動作テスト

Node.jsが必要です。依存パッケージはないため、インストールは不要です。

```sh
npm start
```

ビルド後にローカルサーバーが起動します。ブラウザで http://localhost:8000/ を開いてください。終了するときは `Ctrl+C` を押します。

ポートを変える場合は、環境変数 `PORT` を指定してください。

```sh
PORT=3000 npm start
```

WindowsのPowerShellでは、次のように指定します。

```powershell
$env:PORT=3000; npm start
```

## ビルドと公開

```sh
npm run build
```

公開用ファイルが `dist/` に出力されます。`develop` ブランチで開発し、`master` へマージされるとGitHub ActionsでビルドしてGitHub Pagesへ公開されます。
