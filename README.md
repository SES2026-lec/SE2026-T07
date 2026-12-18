# 八王子くらし｜T07 共同開発用スターター

共通のホーム画面とAI相談を実装済み。ほかの3担当にはURLと差し替え用ページだけを用意しました。
ログイン、ユーザー情報、投稿、検索、DBの方式は各担当が自由に決められます。

## Macで試す
このブランチの SE2026-T07 をVS Codeで開き、ターミナルで bash start.sh を実行。
http://127.0.0.1:5050/home を開く。終了は Control+C。
Python 3.10以上を想定。初回はライブラリ取得にネット接続が必要です。

## 変更する場所
|役割|フォルダ|URL|
|---|---|---|
|共通|hachi_chat/templates と hachi_chat/static|/home|
|AI相談|hachi_chat/ai|/chatbot、POST /api/chat|
|掲示板|hachi_chat/board|/board|
|地域情報検索|hachi_chat/search|/search|
|登録・ログイン|hachi_chat/auth|/login、/register|

各自のフォルダの templates/ 内のHTMLの body ブロック、static/page.css、static/page.js、__init__.py を編集します。
URLと既存の関数名を維持するとホームからのリンクを保てます。機能が完成したら共通ホームの準備中表示も更新してください。
新しい依存ライブラリは担当フォルダに requirements.txt を追加し、インストール方法を共有してください。

## AI担当
APIキーなしではローカルの資料検索デモが動きます。hachi_chat/.env.example を同じ場所の .env にコピーしてDIFY_API_KEYを入力し再起動するとDifyチャットボットに切り替わります。既存の.envは上書きしないこと。
質問と参考資料を外部に送るため個人情報は入力しないでください。資料は前回版の保存データで最新性は保証されません。認証や利用制限はないためローカル演習専用です。
相談履歴はブラウザのタブ内に保持します。掲示板への下書きはAI側がsessionStorageの t07:ai:draft に保存します。掲示板側の読込や投稿は未実装です。
テストは仮想環境で python -m unittest hachi_chat.ai.test_chat を実行。外部APIは模擬応答で確認します。

## メンバー用の起動手順
このブランチを初めて取得する場合は、すでにあるリポジトリの外で実行します。

    git clone -b Hachioji-Kurashi https://github.com/SES2026-lec/SE2026-T07.git T07-kurashi
    cd T07-kurashi
    bash start.sh

既存のチーム用リポジトリを使う場合は作業を保存し、Gitのリモート名を確認して Hachioji-Kurashi の最新版を取得します。
Windowsでは python -m pip install -r hachi_chat/requirements.txt を実行し、python -m flask --app app run --port 5050 で起動します。
トップの / は演習用に維持しています。ホームは /home です。
各担当はこの版から個別ブランチを作って作業し、変更内容をPull Requestで共有してください。
