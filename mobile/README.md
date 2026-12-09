# medi-watch ネイティブ版（Android）

Web 版の画面（`../public/`）をそのまま Android アプリに同梱し、**服薬アラームだけをネイティブ（Java）で動かす**アプリです。Capacitor 8 を使っています。

- アプリを閉じていても、画面が消えていても、ロック中でも、ほかのアプリを使っている最中でも、服薬時刻に全画面で「カメラを起動する」を出し、止めるまで音を鳴らします。音のあいまに「お薬の時間です。○○を3錠服用してください。」と、お薬の名前と用量を読み上げます（スマホの読み上げ機能を使います）。
- API はこれまでどおり Render のサーバー（`public/js/config.js` の `NATIVE_SERVER_ORIGIN`）を使います。サーバー・データベースは Web 版と共通です。
- 家族への「飲み忘れ」などのプッシュ通知は、Firebase Cloud Messaging（FCM）で受け取ります（WebView が Web Push に対応していないため）。`@capacitor/push-notifications` を使い、画面側の処理は `public/js/push.js` にあります。準備は下の「家族へのプッシュ通知（Firebase）」を参照。

## フォルダ構成

```
mobile/
├── package.json            … Capacitor（ルートの package.json とは別。Render には影響しない）
├── capacitor.config.json   … アプリID・アプリ名・同梱する画面（webDir: ../public）・アプリ表示中の通知の出し方
└── android/                … Android Studio で開くプロジェクト
    ├── app/google-services.json         … Firebase の設定（Firebase コンソールからダウンロードして置く）
    └── app/src/main/
        ├── AndroidManifest.xml          … 権限・アラーム画面・受信処理・家族への通知のアイコンとチャンネルの登録
        └── java/jp/mediwatch/app/
            ├── MainActivity.java        … アプリ本体（WebView）。アラームから来たら home.html?take=ID を開く
            └── alarm/
                ├── MediAlarmPlugin.java … Web の画面（alarm.js の NativeAlarm）との窓口
                ├── AlarmAnnouncer.java  … アプリの画面のアラームから頼まれた文を読み上げる
                ├── AlarmBanner.java     … 全画面を離れたときに、画面上部に重ねて出す帯
                ├── AlarmStore.java      … 予定・今日の記録・「あとで」を端末に保存
                ├── AlarmScheduler.java  … 次に鳴らす時刻を AlarmManager.setAlarmClock で予約
                ├── AlarmReceiver.java   … 予約時刻になった／通知の「あとで」
                ├── AlarmRinger.java     … 通知（全画面インテント）を出す・止める
                ├── AlarmSoundService.java … 鳴っているあいだだけ動くサービス（音が止められないように）
                ├── AlarmSound.java      … アラームの音と振動を、止めるまで繰り返す。音のあいまにお薬の名前と用量を読み上げる
                ├── AlarmActivity.java   … 画面いっぱいのアラーム画面
                └── BootReceiver.java    … 再起動・時刻変更のあとに予約し直す
```

`android/app/src/main/assets/public/` は `npx cap sync` で `../public/` からコピーされるもので、git には入れません（`android/.gitignore`）。

## 初めての準備（1回だけ）

1. **Node.js** をインストールする（`npm` / `npx` を使うため。Capacitor 8 には Node.js 22 以上が必要）。
   - https://nodejs.org/ja/download を開き、「Windows」「LTS」と書かれたバージョン、アーキテクチャ「x64」（Snapdragon などの ARM のパソコンなら「ARM64」）を選んで、「Windows インストーラー (.msi)」をダウンロードする。同じページにある「fnm」のコマンド（`winget install Schniz.fnm` など）は別のインストール方法なので、実行しなくてよい。
   - .msi を開き、初期設定のまま「Next」で進める（「Add to PATH」は有効のまま）。
   - 途中の「Tools for Native Modules」の画面（「Automatically install the necessary tools. …」のチェックボックス）は、**チェックを入れずに**「Next」を押す。これは C/C++ で書かれた npm パッケージをコンパイルするための道具（Python・Visual Studio Build Tools・Chocolatey）を追加で入れる設定で、このプロジェクト（ルートの `npm install` も `mobile/` の Capacitor も）では使わない。入れると時間がかかり、不要なソフトも増える。
   - インストール後は **VS Code（ターミナル）を完全に閉じて開き直す**。開いたままのターミナルでは `npm` が見つからない。新しいターミナルで `node -v` と `npm -v` を実行し、バージョンが表示されれば完了。
   - `npm` を実行して「用語 'npm' は、コマンドレット、関数、…として認識されません」と出るときは、Node.js が入っていないか、インストール前に開いたターミナルを使っている。
   - 「このシステムではスクリプトの実行が無効になっているため…」と出るときは、PowerShell で `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` を一度だけ実行してから、もう一度試す。
2. **Android Studio** をインストールする（https://developer.android.com/studio）。初回起動時の案内に従って Android SDK も入れる。詳しい手順は [Android Studioのインストール手順.md](Android%20Studioのインストール手順.md)（SDK Manager で Android 16.0 / API 36 を追加するのを忘れないこと）。
3. ターミナルで次を実行する。
   ```
   cd mobile
   npm install
   npx cap sync android
   ```
4. `npx cap open android` で Android Studio が開く（開かない場合は、Android Studio の「Open」で `mobile/android` を選ぶ）。初回は Gradle の同期に数分かかる。
   - 「Trust and Open Project 'android'?」と出たら「Trust Project」を押す（自分たちのリポジトリなので信頼してよい。「Preview in Safe Mode」ではビルドできない）。
   - 「Please Select Gradle JVM to Import Project」（Java のバージョンが合わない）と出たら「Use JVM 21」を押す。出なくても、同期でエラーになる場合は「File」→「Settings」→「Build, Execution, Deployment」→「Build Tools」→「Gradle」の「Gradle JDK」で jbr-21 を選び、象のアイコン（Sync Project with Gradle Files）で同期し直す。

## 自分のスマホで動かす

1. スマホの「設定」→「デバイス情報」→「ビルド番号」を7回タップして開発者向けオプションを出し、「USB デバッグ」をオンにする。
2. USB でパソコンにつなぎ、スマホに出る「USB デバッグを許可しますか？」で許可する(「設定」→「システム」→「開発者向けオプション」を開き、「USB デバッグ」のスイッチをオンにします。)
3. Android Studio の上部で端末を選び、▶（Run）を押す。

### `public/` を変えたとき
Web の画面を直したら、アプリに取り込み直してから ▶ を押す。
```
cd mobile
npx cap sync android
```
（Web 版は develop へのマージで Render に出るが、**アプリの画面は APK を作り直して入れ直すまで変わらない**。API（サーバー）の変更は、すぐにアプリにも反映される。）

### Java を変えたとき
Java（`android/app/src/main/java/` の中）・`AndroidManifest.xml`・`res/` だけを変えたときは、`npx cap sync android` は要らず、▶ を押すだけでよい（Render へのデプロイでは反映されない）。

### スマホが Android Studio に出ないとき
「USB デバッグを許可しますか？」が出ない・端末を選べないときは、パソコンがスマホを認識できていない。次の順に確かめる。
1. 開発者向けオプションの「USB デバッグ」がオンになっているか（開発者向けオプションを出しただけではオフのまま）。
2. スマホの通知欄の「USB の設定」で「ファイル転送」を選ぶ（「充電のみ」だとダイアログが出ないことがある）。
3. データ転送に対応した USB ケーブルを使う（充電専用のケーブルでは認識されない）。パソコン本体の USB ポートに直接さす。
4. 開発者向けオプションの「USB デバッグ承認の取り消し」を押し、USB デバッグをオフ → オンにしてからつなぎ直す。
5. Pixel 以外の機種は、メーカーの USB ドライバが要ることがある（デバイスマネージャーで「！」が付いていたら未導入）。

認識されたかは、PowerShell で次を実行して確かめる。`device` と出れば成功、`unauthorized` ならスマホの画面で許可する、何も出なければ未認識。
```
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices
```

作業を終えるとき（テスト用のお薬の削除、Android Studio の終了など）と、再開するときの手順は [開発を一時終了するときの手順.md](開発を一時終了するときの手順.md) を参照。

## パソコン・スマホを変えたとき

Git に入っていないもの（`node_modules/`、`android/app/src/main/assets/public/` などの `npx cap sync` で作られるファイル、Android Studio の設定 `.idea/`、`local.properties`）は、パソコンごとに作り直す必要がある。また、USB デバッグの許可は「パソコンとスマホの組み合わせ」ごと、アラームの権限はスマホごとに必要になる。

| 手順 | 違うパソコン | 違うスマホ（同じパソコン） | 同じパソコン・同じスマホで続きの作業 |
|---|---|---|---|
| Node.js（LTS）のインストール | 必要 | 不要 | 不要 |
| Android Studio・SDK（API 36）のインストール | 必要 | 不要 | 不要 |
| `npm install` | 必要 | 不要 | `mobile/package.json` が変わったときだけ |
| `npx cap sync android` | 必要 | 不要 | `public/` を変えたときは毎回 |
| Android Studio で開く（Trust Project・Gradle JVM 21 の選択） | 必要 | 不要 | 不要 |
| スマホの開発者向けオプション・USB デバッグ ON | 不要（同じスマホなら） | 必要 | 不要 |
| 「USB デバッグを許可しますか？」で許可 | 必要 | 必要 | 不要（「常に許可」にした場合） |
| マイページの「お薬の時間のアラーム」の4つの設定 | 不要（同じスマホなら） | 必要 | 不要 |
| 電池の最適化を「制限なし」にする | 不要（同じスマホなら） | 機種によって必要 | 不要 |
| 署名用の鍵（keystore） | **新しく作らない**。最初に作った鍵ファイルを新しいパソコンへコピーして使う | 不要 | 不要 |

- 署名用の鍵を新しく作り直すと別のアプリ扱いになり、相手のスマホで更新版を上書きインストールできなくなる。
- `npx cap sync` のあと、`capacitor.build.gradle` や `capacitor.settings.gradle` が Git で「変更あり」になることがある。中身が改行コード（LF/CRLF）の違いだけなら、コミットしなくてよい（`git checkout -- mobile/android` で戻せる）。

## 動作の確認

1. アプリでログインし、マイページの「お薬の時間のアラーム」の4つの設定をすべて「済み ✓」にする。
2. 「お薬」で、2〜3分後の時刻にお薬を登録する。
   - 予約された時刻を確かめたいときは、PC の Chrome の `chrome://inspect` でアプリのコンソールを開き、次を実行する（マイページには次のアラームの日時を表示しない）。

     ```js
     NativeAlarm.status().then((s) => s.nextAlarmAt ? new Date(s.nextAlarmAt).toLocaleString('ja-JP') : '予定なし')
     ```
3. 次の状態で、それぞれ時刻にアラームが出て鳴ることを確認する。
   - アプリを開いたまま
   - ホームボタンでアプリを閉じ、別のアプリ（Chrome など）を使っている最中
   - 画面を消して（ロックして）待つ
   - 最近使ったアプリの一覧からアプリを消した状態
4. 「カメラを起動する」で、ロック解除 → ホームの撮影画面でカメラが起動することを確認する。
5. 「あとで」で5分後にもう一度鳴ることを確認する。
   - 「カメラを起動する」で開いた撮影画面を、記録せずに「×」で閉じた場合も、「5分後にもう一度お知らせします」と表示され、5分後にもう一度鳴ることを確認する（撮影画面の前後に、アプリ内の「お薬の時間です」の画面が出ないことも確認する）。
   - 「あとで」にしてから5分のあいだにアプリを開き、アプリ内の「お薬の時間です」の画面が出ないことを確認する（5分後に、音つきでもう一度鳴る）。
   - 同じ時刻にお薬を2つ登録し、「カメラを起動する」で1つ目だけを記録する。アプリ内の「お薬の時間です」の画面が2つ目を知らせ、2つ目のお薬だけが「お薬の時間です。○○を…服用してください。」と声で読み上げられること（アラームの音と振動は出ない）、そのままホームボタンでアプリを閉じると、5分後に2つ目のアラームが音つきで鳴り、読み上げも2つ目のお薬だけであることを確認する。
   - 同じ時刻にお薬を2つ登録し、アラームの画面で「飲みました（映像なしで記録する）」を押す。アプリ内の「お薬の時間です」の画面が出て声で読み上げているあいだに、スマホの音量ボタンを押すと「アラーム」の音量が変わり、声の大きさが変わることを確認する。画面を「あとで」などで閉じたあとは、音量ボタンで「メディア」の音量が変わることも確認する。
   - 鳴っているあいだにホームボタンを押し、画面の上部に「お薬の時間です」の帯がすぐ出ること、通知は画面の上部に重なって出ないこと（通知欄には入る）、「アラームを開く」で全画面に戻り、帯が消えることを確認する。帯が出ているあいだに画面を消して点け直すと、アラームの全画面が出ることも確認する。
   - 通知を横に払って消すと音が止まること、そのあと5分たつ前にアプリを開くと、アプリ内の「お薬の時間です」の画面が出てお薬が読み上げられること、何もしなければ5分後にもう一度鳴ることを確認する。
6. 服薬時刻より前にホームの「お薬を飲む」から記録し、その時刻に鳴らないことを確認する。
7. スマホを再起動してからも鳴ることを確認する。
8. 服薬時刻の前にスマホの電源を切り、時刻を過ぎてから（60分以内に）電源を入れる。ロックを解除して数秒〜数十秒後に、アプリを開かなくてもアラームが鳴ることを確認する。
   - 鳴らない場合は、機種の設定でアプリの「自動起動」が止められていないかを確かめる（Xiaomi・OPPO などは、初期設定では起動時の知らせをアプリに渡さない）。

9. 家族へのプッシュ通知（下の「家族へのプッシュ通知（Firebase）」の準備が済んでから）
   - 見守る側のアカウントでアプリにログインし、マイページの「ご家族のお知らせ」で「お知らせを受け取る」を押す（すでに「通知は有効です ✓」なら押さなくてよい）。
   - 「テスト通知を送る」を押し、通知が届くことを確認する。ホームボタンでアプリを閉じた状態・最近使ったアプリの一覧から消した状態でも試す。
   - 「通知の状態を確認する」で、「Firebase の鍵（アプリへの通知）：設定済み」と「うちアプリ 1 台」以上になっていることを確認する。
   - 見守られる側のアカウントで数分後のお薬を登録し、記録しないまま服薬時刻から30分待つ。見守る側のスマホに「まだお薬の記録がありません：○○さん」が届き、タップするとその人の情報を表示したホーム画面が開くことを確認する。

### ログ（確認用）
アプリの画面のコンソール：パソコンの Chrome で `chrome://inspect` を開き、USB でつないだスマホのアプリ（WebView）の「inspect」を押す。
ネイティブ側のログ：Android Studio の「Logcat」で `MediAlarm` を検索する。家族への通知は `Capacitor/Plugin` や `FirebaseMessaging` で検索する。
サーバー側の送信のログ：Render の「Logs」で `[notificationService]` を検索する。

## 家族へのプッシュ通知（Firebase）

アプリの画面（WebView）は Web Push に対応していないため、アプリへの通知は Firebase Cloud Messaging（FCM）で送る。サーバーは `firebase-admin` で送り、Web 版（ブラウザ）へはこれまでどおり Web Push で送る。

1. Firebase コンソール（https://console.firebase.google.com）でプロジェクトを作り、Android アプリ（パッケージ名 `jp.mediwatch.app`）を追加する。
2. ダウンロードした `google-services.json` を `mobile/android/app/` に置く（`build.gradle` と同じ階層）。このファイルがあると、`android/app/build.gradle` が Firebase のプラグインを自動で使う。無いままビルドするとアプリは動くが、家族への通知は届かない。
3. 「プロジェクトの設定」→「サービス アカウント」→「新しい秘密鍵を生成」でダウンロードした JSON の中身を、Render の環境変数 `FIREBASE_SERVICE_ACCOUNT` に貼り付ける。**この JSON は秘密の鍵なので、リポジトリには置かない。**
4. Supabase の SQL Editor で `src/supabase/migrations/0007_fcm_push.sql` を実行する。
5. `npm install` → `npx cap sync android` を実行し、APK を作り直す。

- アプリでは、自分のお薬の時間の「お薬の時間です」の通知はサーバーから送らない（端末のアラームが知らせるため、二重になるのを防ぐ）。届くのは家族向けのお知らせ（服薬完了・服薬映像・飲み忘れ・見守りの終了）だけ。
- 通知は「ご家族のお知らせ」という通知チャンネル（重要度「高」）で出す。チャンネルは `public/js/push.js` が登録のときに作る。
- アプリを開いているあいだに届いた通知も、`capacitor.config.json` の `presentationOptions` の設定で画面の上部に出す。

### アイコンを変えるとき
アプリのアイコン（Web 版の `public/assets/` と、`android/app/src/main/res/mipmap-*/`）は、リポジトリのルートの `scripts/generate-icons.ps1` で描いている。図柄や色を変えるときはこのスクリプトを直し、ルートで次を実行して全サイズを作り直す（Windows 標準の機能だけで動く）。
```
powershell -ExecutionPolicy Bypass -File scripts/generate-icons.ps1
```
アダプティブアイコン（Android 8 以降）の背景色は `android/app/src/main/res/values/ic_launcher_background.xml`。アイコンを変えたら APK を作り直して入れ直す。スマホによってはホーム画面に古いアイコンが残るので、そのときはアプリを一度アンインストールしてから入れる。

## 他の人のスマホに配る（APK）

1. Android Studio の「Build」→「Generate Signed App Bundle or APK…」→「APK」を選ぶ。
2. 初回は「Create new…」で署名用の鍵（keystore）を作る。**この鍵ファイルとパスワードは無くさないこと**（無くすと、同じアプリとして更新版を入れられなくなる）。鍵は git に入れない。
3. 「release」を選んで作成すると、`mobile/android/app/release/app-release.apk` ができる。
4. APK を Google ドライブなどで渡し、相手のスマホでタップしてインストールしてもらう。途中で「提供元不明のアプリ」の許可を求められたら、許可してもらう。
5. インストール後、相手のスマホでも、マイページの「お薬の時間のアラーム」の設定を済ませてもらう。
   - 「ほかのアプリの上に重ねて表示」がオンにできない（灰色）場合は、スマホの「設定」→「アプリ」→「お薬手帳」→ 右上の「︙」→「制限付き設定を許可」を押してから、もう一度設定する（ストア以外から入れたアプリで出ることがある）。

更新版を配るときは、`android/app/build.gradle` の `versionCode` を1つ増やし、同じ鍵で作り直す。詳しい手順と、うまく上書きできないときの対処は [他の人のアプリを更新する手順.md](他の人のアプリを更新する手順.md) を参照。

## 注意
- **サーバーの URL**：`public/js/config.js` の `NATIVE_SERVER_ORIGIN` を Render の本番 URL にしておくこと。違うと、アプリからログインできない。
- **サーバー側の CORS**：アプリ（`https://localhost`）から API を呼べるよう、`server.js` で許可している。サーバーの変更は develop へのマージで Render に反映されてから、アプリで確認できる。
- 機種によっては、電池の最適化でアプリが止められ、鳴らないことがある。その場合は「設定」→「アプリ」→「お薬手帳」→「電池」で「制限なし」にする。
- Google Play で配る場合は、全画面インテント（`USE_FULL_SCREEN_INTENT`）と正確なアラーム（`USE_EXACT_ALARM`）の利用について、Play Console での申告が必要になる。
