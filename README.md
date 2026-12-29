# Swarm Tower Defense

大量の敵の群れを砲台で迎撃する、ブラウザ向けタワーディフェンスゲームです。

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

### スマートフォンでテスト（LAN内）

パソコンとスマートフォンを同じWi-Fiにつないで、次を実行します。

```sh
npm run start:lan
```

起動時に表示される `LAN test server: http://192.168.x.x:8000/` のようなURLを、スマートフォンのブラウザで開いてください。Windowsでファイアウォールの許可を求められたら、プライベートネットワークでのみ許可してください。

通常の `npm start` はパソコン自身からのみ開ける設定です。`start:lan` は同じネットワーク内の端末から開けるようになるため、信頼できる自宅などのネットワークでのみ使ってください。

## ビルドと公開

```sh
npm run build
```

公開用ファイルが `dist/` に出力されます。`develop` ブランチで開発し、`master` へマージされるとGitHub ActionsでビルドしてGitHub Pagesへ公開されます。
