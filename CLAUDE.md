# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 運用ルール（必ず守ること）
- 回答は常に日本語で行う。
- コマンド実行の確認時に表示する説明文（ツール呼び出しの description など）も日本語で書く。
- ブランチ運用: 作業は必ず `feature/xxxx` ブランチで行い、`develop` へPRを出してマージする。`main` はアプリ完成時に `develop` からマージする予定のため、それまでは `main` への直接のコミット・push・マージは行わない。
- デプロイ: Render。`develop` へのマージで自動デプロイされる（つまり develop へのマージ＝本番反映）。
- 動作確認: 開発者は Render にデプロイされたサイト（HTTPS）を開いて動作を確かめる。`localhost` での確認を前提にしない。確認方法を案内するときは次の点に従う。
  - 変更は `develop` へのマージ後、Render の自動デプロイが終わってから確認できる。未確認の変更がそのまま本番に出ることになるため、確認用のログ（`console.info` など）は残す期間を決め、確認が終わったら消すよう案内する。
  - PC で確認するときは、Render の URL をブラウザで開き、F12 の開発者ツール（コンソール）を見る。
  - スマホで確認するときは、端末単体ではコンソールを見られない。Android は PC の Chrome の `chrome://inspect`（USB でつないでリモートデバッグ）、iPhone は Mac の Safari の「開発」メニューを使って、Render の URL を開いたスマホのコンソールを見る。
- メール送信: Brevo を使用（Supabase Auth の SMTP 経由。テンプレートは `src/supabase/templates/`）。
- アプリの挙動（画面の表示・文言・操作の流れなど、利用者から見て変わること）を修正・追加したときは、ルートの `利用者目線のアプリ挙動一覧.md` の該当箇所も同じ作業の中で更新し、ソースコードと食い違わないようにする。変更したファイルの一覧にも含めること。
- `docs/` の資料は卒論の参考資料であり、実装の根拠には使わない。仕様・挙動はソースコードとマイグレーションを正とする（`docs/` 内の README は古い記述を含む）。
- 卒論用のメモ: このプロジェクトで何か作業をしたときは、卒論に書けそうな内容を次のフォルダに `.md` ファイルとして記録する。
  - 卒論の「工夫したこと」として書ける内容 → `docs/卒論(参考資料)/卒論の工夫したこととして書ける内容/`
  - 卒論の「考察」として述べられる内容 → `docs/卒論(参考資料)/卒論の考察として述べられること/`
  - 同じテーマの `.md` ファイルがすでにある場合は、新しいファイルを作らずにその内容へ追記する。
  - 記録・追記した `.md` ファイルも、変更したファイルの一覧に含めること。

## Git操作について
- git 操作（ブランチ作成・コミット・push・PR 作成）は行わないこと。開発者が自分で行う。
- 実装が終わったら、変更したファイルの一覧と、コミットメッセージ案・PR 説明文案（変更の概要／変更した理由／確認・テストした内容）を提示すること。
  - これは、ファイルを編集した依頼のたびに毎回行う。コードの変更だけでなく、ドキュメント（`.md`）・設定ファイル・`CLAUDE.md` だけを変えたときも同じ。
  - コミットメッセージ案と PR 説明文案は、その依頼で編集したファイルの内容を対象にして書く（前の依頼の変更と同じ PR に含める場合でも、「追記する行」だけでなく、その回の変更についての案を省略せずに示す）。
  - ファイルを編集しなかった依頼（質問への回答だけなど）では提示しなくてよい。
- 処理を終えるたびに、回答の最後に「このあと開発者がすること」を短く箇条書きで示す（例: 「Android Studio で ▶（Run）を押す」「develop へマージし、Render のデプロイを待って確認する」「Supabase の SQL Editor でマイグレーションを実行する」）。変更の種類（`public/`・API・Java・マイグレーション・ドキュメントだけ など）に合わせて必要なものだけを書き、することが無ければ「特になし」と書く。
  - ターミナルで実行するものは、「`mobile/` で実行する」のような言葉だけにせず、フォルダを移動するコマンド（`cd mobile` など）も含めて、そのまま貼り付けて実行できる形でコードブロックに示す。どのフォルダから実行する前提か（例: プロジェクトのルート）も書く。
- PR 説明文案は、GitHub にそのまま貼り付けられるよう、Markdown の生テキストを ```markdown のコードブロックに入れて提示する。書式は次のとおり:
  - 各セクションの見出しは `## 変更の概要` `## 変更した理由` `## 確認・テストした内容` のように `##` を付ける。
  - 見出しの前後、セクションの間には必ず空行を入れる。
  - 本文の各項目は `- ` で始まる箇条書きにする。
  - 末尾の署名行（🤖 Generated with ...）の前にも空行を入れる。
- コードを修正・追加したときは、その変更で「何ができるようになったか（利用者・開発者から見て変わること）」を箇条書きで列挙すること。
- 処理を終えるたびに、「できなかったこと」も箇条書きで示す。依頼のうち実現できなかったこと、確認・テストできなかったこと（実機での動作など）、原因が推測のままで確かめられていないこと、見送ったことを書く。無い場合も省略せず、「特になし」と書く。
  - ファイルを編集しなかった依頼（質問への回答だけなど）でも、回答の最後に必ず示す。

## 概要
medi-watch は電子お薬手帳の Web アプリ（PWA）。患者が服薬を記録し（映像つきも可）、家族にプッシュ通知が届く。1つの Express サーバーが API と静的フロントエンドを同一オリジンで配信する。画面の文言・コードコメント・エラーメッセージは日本語で書かれているので、その方針を守る。

## コマンド
- `npm install`
- `npm run dev`: `node --watch server.js`（変更時に自動再起動）
- `npm start`: 本番用の起動
- アプリ: http://localhost:3000 ／ ヘルスチェック: `GET /api/health`
- テストランナー・リンター・ビルド工程はない。フロントは素のファイルをそのまま配信している。動作確認は Render にデプロイしたサイトをブラウザで開いて行う（「運用ルール」の「動作確認」を参照）。`POST /api/push/test` を使うと、cron を待たずにログイン中の本人の端末へテスト通知を送れる。
- VAPID 鍵の生成: `npx web-push generate-vapid-keys`
- ネイティブ版への通知（FCM）には、環境変数 `FIREBASE_SERVICE_ACCOUNT`（Firebase のサービスアカウントの JSON。秘密の鍵）が要る。未設定ならアプリへの通知だけが送られない。
- 初期設定: `.env.example` を `.env` にコピーする。`DEBUG_AUTH=true` にすると、本番以外で認証の詳細ログが出る。
- カメラ・プッシュ通知・Service Worker は HTTPS か `localhost` でのみ動く。

## アーキテクチャ

### バックエンド（`server.js`, `src/`）
- `server.js` は `/api/{auth,care-groups,medications,schedules,logs,push}` をマウントし、`public/` を静的配信して、待ち受け開始後に `startReminderCron()` を呼ぶ。Helmet の CSP は意図的に無効にしている（jsQR の CDN とカメラを使うため）。Morgan は `verify-email.html` / `reset-password.html` のクエリ文字列を伏せて記録する（使い捨てトークンが含まれるため）。
- `src/supabase/supabase.js` は3種類のクライアントを提供する。**必ず用途どおりに使い分けること:**
  - `supabaseAdmin`（service_role、RLS をバイパス）: cron・通知処理、`auth.getUser(token)` / `auth.admin.*` 用。このクライアントで `signInWithPassword` / `refreshSession` / `verifyOtp` を**絶対に**呼ばない。そのユーザーのセッションが残り、以後の admin のクエリがすべてそのユーザーの権限で動いてしまう。
  - `createAuthClient()`: リクエストごとに新しく作る anon クライアント。サインアップ／ログイン／OTP／リフレッシュの処理はすべてこれを使う（`src/routes/auth.js`）。
  - `createUserClient(token)`: ユーザー権限で RLS が適用される。`requireAuth`（`src/middleware/auth.js`）がこれを `req.supabase` として、`req.user`・`req.accessToken` と一緒に付与する。ルートのハンドラは `req.supabase` 経由でクエリし、アクセス制御を RLS に任せる。
- ルートの書き方: ハンドラを `asyncHandler` で包み、DB エラーは `sendSupabaseError(res, error, '日本語メッセージ')`（`src/lib/utils.js`）で返す。この関数が PG のエラーコードを HTTP ステータスと `code` に変換する。エラーのレスポンスは `{ code?, error: '<そのまま利用者に見せてよい日本語>' }` の形で、フロントは文言ではなく `code` で分岐する。
- `src/services/reminderCron.js` は node-cron で毎分、Web プロセス内で動く。処理順は、有効なスケジュールから今日の `pending` の `medication_logs` を作成 → 患者へリマインド通知 → `scheduled_at` から30分過ぎても pending のままのログについて家族へ「まだお薬の記録がありません」の通知（type は `medication_missed`。`notification_logs` で二重送信を防ぐ）。本人のスキップは別の種類（`medication_skipped`、「スキップ：○○さん」）で、`src/routes/logs.js` からすぐ送る。アラームの「あとで」はサーバーに伝わらない（ブラウザの localStorage と端末の中だけで持つ）。**日付・時刻はすべて JST（`+09:00`）で扱う。** Render などのサーバーは UTC で動くため。
- `src/services/notificationService.js` がプッシュ通知を送信する（`notifyCareGroup`, `sendToSubscription`, `vapidConfigured`, `fcmConfigured`）。宛先（`push_subscriptions.kind`）がブラウザ（`webpush`）なら `web-push`、ネイティブ版（`fcm`）なら `firebase-admin` で送る。cron の「お薬の時間です」のリマインドは `webpush` の端末だけに送る（ネイティブ版は端末のアラームが知らせるため）。家族への服薬の通知は記録（お薬）1つにつき1通で、本文にお薬の時刻と名前を入れる。通知をタップすると `home.html?view=<本人のID>&focus=<記録ID>` が開き、ホームがそのお薬のカードを跳ねさせて示す（`sw.js`・`push.js`・`home.js` の `showNotifiedCard`）。`src/services/jahisParser.js` は薬局の JAHIS 形式の QR コードを解析する。

### データベース（`src/supabase/migrations/`）
- マイグレーションツールは使っていない。番号つきの各 `.sql` を Supabase の SQL Editor に貼り付けて、番号順（0001 → 0002 → …）に実行する。スキーマ変更は次の番号のファイルとして追加し、既存ファイルと同じヘッダーコメント（目的・実行場所・前提となるマイグレーション）を付ける。
- テーブル: `profiles`, `care_groups`, `care_group_members`, `medications`, `medication_schedules`, `medication_logs`, `push_subscriptions`, `notification_logs`。服薬映像は Storage バケット `medication-videos` に保存する。
- RLS の権限判定は `SECURITY DEFINER` のヘルパー関数（`is_group_member`, `can_view_patient`, `can_view_patient_video` など。0003 で追加）にまとめている。ポリシー同士が互いのテーブルを参照して再帰する問題（42P17）を避けるため。新しいポリシーも同じ方式で追加し、互いのテーブルを参照するポリシーは書かない。
- 0004（相互見守り）: 1つのアカウントが「見守る側」と「見守られる側」の両方になれる。`profiles.role` で表示する画面を分けることはもうしない。1人が持てる見守りグループ（招待コード）は1つまで。見守り相手の一覧は RPC の `list_my_watchers` / `list_my_watching` で取得する。
- 0005（使う機能の選択）: `profiles.can_watch`（家族を見守る）／`can_be_watched`（家族に見守ってもらう）で使える機能を決める。登録画面の「使い方」（`watched` / `watcher` / `self`）で初期値が決まり、マイページで変更できる。OFF の人の見守り開始・招待コード発行や、相手がいるあいだの OFF はDBのトリガーが止め、`HINT` の識別子を `sendSupabaseError` が `code` に変換する。`profiles.role` は並び順・初期表示だけに使う。
- 0006（招待コードの作り直し）: 招待コードは `generate_invite_code()` が作る英大文字・数字8文字のランダムな値（見間違えやすい文字は除く）。見守られる本人が見守りを外すとトリガーで自動的に作り直され、本人は RPC `regenerate_my_invite_code`（`POST /api/care-groups/mine/regenerate`）でも作り直せる。照合は大文字・小文字を区別しない。
- 0007（ネイティブ版の FCM）: `push_subscriptions.kind`（`webpush` / `fcm`）を追加。FCM のトークンは `endpoint` 列に入れ、`p256dh`・`auth_key` は `webpush` のときだけ必須。
- 0008（スキップの通知）: `notification_logs.type` の CHECK 制約に `medication_skipped` を追加。
- 0009（時刻ごとのアラームの ON / OFF）: `medication_schedules.alarm_enabled` を追加（既定 TRUE）。OFF の時刻は `alarm.js`（アプリの中のアラームと `NativeAlarm.sync`）と cron の「お薬の時間です」のリマインドから除く。記録の作成と家族への `medication_missed` はそのまま。`alarm_enabled` だけを変えた更新では `updated_at` を動かさないトリガーに差し替えている。
- `src/supabase/templates/*.html` は Supabase Auth のメールテンプレート（ダッシュボードで設定する）。

### フロントエンド（`public/`）
- バンドラーもモジュールも使わない、素の JS によるマルチページ構成。各 HTML は通常の `<script>` タグで、まず `js/config.js`（`window.APP_CONFIG`）→ `js/api.js` を読み込む。ログイン後の画面はその後に `js/ui.js` → `js/push.js` →（`home`・`medications`・`logs` は `js/viewTarget.js`）→ `js/alarm.js` → `js/pages/<page>.js` を読み込む。認証系の画面（`login` / `signup` / `verify-email` / `reset-password`）は `js/validate.js` → `js/ui.js` を読み込み、画面の処理は HTML 内のインラインスクリプトに書かれている。共通処理はグローバル変数としてページから参照されるため、読み込み順が重要。
- `api.js`: `Session`（localStorage のキー `okusuri_techo_session`）、`ApiError`（`code`/`status`/`field`）、fetch のラッパー。`/api/auth/refresh` でアクセストークンを自動更新する。更新処理は1つだけ実行して共有するため、同時に複数のリクエストがあってもリフレッシュトークンを使い切らない。
- `ui.js`: トースト、`handleApiError`、`requireLoginOrRedirect`、ナビゲーション。
- `viewTarget.js`（`ViewTarget`）: 表示する人（自分／見守っている家族）の切り替え。選んだ人は localStorage に保存し、ホーム・お薬・記録のタブで共有する。家族の表示中は `body.is-watching` になり、配色が変わる。
- `alarm.js`（`MedAlarm`）: アプリを画面に表示しているあいだの服薬アラーム。各ページで `MedAlarm.start()` を呼ぶ。服薬時刻から60分以内の未記録の予定について、全画面の表示と繰り返しの音を出す。お薬が2つ以上のときは、お薬ごとに「カメラで記録する」「映像なし」のボタンを並べ、撮影・記録・家族への通知はお薬1つずつ行う（記録すると `markRecorded` で残りのお薬をすぐ出し直す）。ホーム以外でカメラのボタンを押すと `home.html?take=<スケジュールID>` へ移動する。`POST /api/logs/take-many`・`skip-many` は、一時期の版のアプリのためだけに残している（通知は記録ごとに送る）。
- `sw.js` は `public/` の直下に置いたままにする。アプリ全体をスコープに含めるため。
- アカウントの削除は `POST /api/auth/delete-account`（パスワードで本人確認。違うときは 401 ではなく 403 `WRONG_PASSWORD`。401 だと画面がログイン切れと見なすため）だけで行う。FCM の宛先を読み出す → 映像を消す → `auth.admin.deleteUser`（ほかのテーブルは CASCADE）→ 読み出した端末へデータメッセージ `account_deleted` を送る、の順。
- ネイティブ版の端末のアラームは、アカウントが削除されたら止まる（`mobile/` の `AlarmAccount`）。気づく機会は、鳴らす前と、アプリを開いたとき（どちらも `POST /api/auth/alarm-status` で確かめる）、および FCM の `account_deleted`（`AccountMessagingService`。プラグインの `MessagingService` を受け継ぎ、マニフェストで差し替えている）の3つ。止めるのはサーバーが 410 `ACCOUNT_DELETED` と答えたときだけで、通信できない・ログインの期限切れのときは鳴らす。確かめるには、ログインのトークンではなくアラーム用の鍵（`src/lib/alarmKey.js`。service_role キーから作る署名つき。DB には保存しない）を使う。鍵は `NativeAlarm.linkAccount()` が `POST /api/auth/alarm-key` で受け取って端末に渡す。
- `alarm.js` の `NativeAlarm` は、ネイティブ版のときだけ動く（Web 版では何もしない）。`MedAlarm` が予定を取得するたびに `NativeAlarm.sync()` で端末のアラームを予約し直す。アプリの中で知らせているお薬は `NativeAlarm.setAppAlarm()` で端末に伝え、記録しないままアプリを離れると、`MainActivity` の onStop（`AlarmRinger.onAppHidden`）で端末のアラームが約5秒後に引き継いで鳴らす。ネイティブ版かどうかは `APP_CONFIG.IS_NATIVE_APP`（`config.js`）で判定する。
- 高齢の利用者を想定しているので、平易で丁寧な日本語の文言と、大きく分かりやすい UI を優先する。

### ネイティブ版（`mobile/`、Android のみ）
- Capacitor 8 で `public/` をそのまま Android アプリに同梱し、服薬アラームだけを Java（`mobile/android/app/src/main/java/jp/mediwatch/app/alarm/`）で作っている。手順は `mobile/README.md`。
- `mobile/` は独自の `package.json` を持つ。Capacitor などの依存はルートの `package.json` に入れない（Render のビルドに影響させないため）。
- アプリの画面は `https://localhost` から開くため、API は `config.js` の `NATIVE_SERVER_ORIGIN`（Render の URL）へ送る。`server.js` は `/api` でこのオリジンだけを CORS で許可している。
- `public/` を変えたら、`mobile/` で `npx cap sync android` を実行して取り込み、APK を作り直すまでアプリの画面には反映されない（API の変更はすぐ反映される）。
- バンドラーを使わないので `@capacitor/core` は読み込まない。ネイティブのプラグインは `window.Capacitor.nativePromise('MediAlarm', メソッド名, 引数)` で呼ぶ。
- WebView は Web Push に対応していないため、ネイティブ版の家族への通知は Firebase Cloud Messaging（`@capacitor/push-notifications`）で受け取る。`push.js` の `PushSetup` が、ネイティブ版かどうかで Web Push と FCM を切り替える。プラグインは `window.Capacitor.nativePromise('PushNotifications', …)` と `window.Capacitor.addListener('PushNotifications', …)` で呼ぶ。通知をタップしたときの画面の移動のため、`push.js` はログイン後のすべての画面で読み込む。`mobile/android/app/google-services.json`（Firebase コンソールで取得）が無いと、ビルドはできるが通知は届かない。
