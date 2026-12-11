# アプリ（APK）を配る手順

ネイティブ版（Android）のアプリを、ほかの人のスマホに入れてもらうときの手順です。Google Play は使わず、開発者が作った APK を直接渡します。

相手によって、手順が分かれます。それぞれの章に、最初から最後までの流れを書いています。

| 相手 | 見る章 |
|---|---|
| まだ APK を渡していない人（初めて入れる人） | [A. 初めて渡す人に最新の APK を渡す](#a-初めて渡す人に最新の-apk-を渡す) |
| すでに APK を渡している人（入れてある人） | [B. すでに渡している人のアプリを新しい版にする](#b-すでに渡している人のアプリを新しい版にする) |

---

## A. 初めて渡す人に最新の APK を渡す

まだアプリを入れていない人に、新しく入れてもらう手順です。

### 流れ

1. APK を作り直す必要があるかを確かめる（A-1）
2. 作り直すときは、最新のコードを取り込み、アプリに反映して、署名つき APK を作る（A-2〜A-5）
3. 相手に渡してインストールしてもらう（A-6）
4. 相手のスマホで最初の設定をしてもらう（A-7）

### A-1. APK を作り直す必要があるかを確かめる

| 前回 APK を作ってから変えたもの | すること |
|---|---|
| 何も変えていない・サーバー（`server.js`・`src/`）や DB だけ | 手元の `mobile/android/app/release/app-release.apk` をそのまま渡せる。**A-6 へ進む** |
| `public/`（画面・JS・CSS） | A-2〜A-5 で作り直す |
| Java・`AndroidManifest.xml`・`res/`（アイコンなど） | A-2〜A-5 で作り直す |

- サーバーは Web 版と共通なので、サーバー・DB の変更は Render へのデプロイだけでアプリにも反映される。
- アプリの画面（`public/`）は APK の中に入っているため、古い APK を渡すと古い画面のままになる。変更があるときは、先に作り直してから渡す。
- 手元に APK が無い（誰にも配ったことがない）ときも、A-2〜A-5 で作る。

### A-2. 最新のコードを取り込む

プロジェクトのルートで実行する。

```
git checkout develop
git pull
```

### A-3. `public/` の変更をアプリに取り込む

プロジェクトのルートで実行する。

```
cd mobile
npm install
npx cap sync android
```

`npm install` も毎回実行する。`mobile/package.json` に部品（プラグイン）が増えたのに入れていないと、APK を作るときに「No matching variant of project :capacitor-push-notifications was found」のようなエラーで失敗する。

### A-4. バージョン番号を上げる

`mobile/android/app/build.gradle` の次の2行を変える。

```gradle
versionCode 2        // 前の番号より必ず1つ以上大きくする（作り直すたびに増やす）
versionName "2"      // 画面に出る版の名前。versionCode と同じ値でよい
```

- `versionCode` は Android が「新しい版かどうか」を判断する番号で、整数しか書けない。前より大きくないと上書きできない。
- `versionName` は人に見せるための名前（スマホの「設定」→「アプリ」→「お薬手帳」のアプリ情報などに出る）で、更新の判断には使われない。`versionCode` と同じ値（`"2"`、`"3"`…）にしておくと、相手のスマホに入っている版を確かめやすい。`"2.0"` のように小数点を付ける必要はない。
  - `versionName` は文字列なので、`"2"` のように `"` で囲む。
- 初めて渡す人だけに渡すときも、作り直したら必ず上げる。同じ APK を、すでに渡している人にも B の手順で渡すことになるため。
- 誰にも配ったことがない最初の1回は、上げなくてよい。

### A-5. 署名つき APK を作る

1. Android Studio の「Build」→「Generate Signed App Bundle or APK…」→「APK」を選ぶ。
   - 新しい版の Android Studio では、「Build」→「Generate App Bundles or APKs」→「Generate Signed App Bundle or APK…」のように、一段下のメニューに入っている。
   - メニューが灰色で選べないときは、Gradle の同期（読み込み）が終わっていない。右下に「Importing 'android' Gradle Project」などの進み具合が出ているあいだは待つ。終わっても灰色のままなら、「File」→「Sync Project with Gradle Files」を押して、同期が終わるのを待つ。
   - APK を作るのに、スマホをパソコンにつなぐ必要はない。
2. 「Choose existing…」で、**最初に作った鍵ファイル（.jks）を選ぶ**。「Create new…」は押さない。
   - 初めて渡す人にも、すでに渡している人と同じ鍵で作った APK を渡す。鍵が違うと、その人があとで更新版を上書きできなくなる。
   - 鍵をまだ一度も作っていない（誰にも配ったことがない）ときだけ、「Create new…」で鍵を作る。
3. 鍵のパスワード・エイリアス（Key alias）・エイリアスのパスワードを入れる。
4. 「release」を選んで作成すると、`mobile/android/app/release/app-release.apk` ができる。
   - 成功したときは、右下の通知に「Generate Signed APK — Build completed successfully … Build variant 'release'」と出る。通知の「locate」を押すと、APK のあるフォルダが開く。
   - 下の「Build」タブが「Build android: finished」なら成功（⚠ の警告が付いていてもよい）。「Build android: failed」なら失敗で、APK はできていない（A-8 を見る）。
   - `app-release.apk` の更新日時が、今作った時刻になっていることも確かめる（古い APK を渡さないため）。

### A-6. 相手に渡してインストールしてもらう

1. `app-release.apk` を Google ドライブなどで渡す。
2. 相手のスマホで APK をタップして、インストールしてもらう。
   - 途中で「提供元不明のアプリ」の許可を求められたら、許可してもらう。

### A-7. 相手のスマホで最初の設定をしてもらう

初めて入れたときは、次の設定が必要です（B の上書きでは要りません）。

1. アプリを開き、アカウントを登録するか、ログインしてもらう。
2. マイページの「お薬の時間のアラーム」の4つの設定を、すべて「済み ✓」にしてもらう。
   - 「ほかのアプリの上に重ねて表示」がオンにできない（灰色）ときは、スマホの「設定」→「アプリ」→「お薬手帳」→ 右上の「︙」→「制限付き設定を許可」を押してから、もう一度設定してもらう（ストア以外から入れたアプリで出ることがある）。
3. 機種によっては、電池の最適化でアプリが止められ、アラームが鳴らないことがある。そのときは「設定」→「アプリ」→「お薬手帳」→「電池」を「制限なし」にしてもらう。
4. Xiaomi・OPPO などの機種では、アプリの「自動起動」を許可してもらう（再起動のあとにもアラームが鳴るようにするため）。
5. 家族を見守る人（家族へのお知らせを受け取る人）には、マイページの「ご家族のお知らせ」で「お知らせを受け取る」を押してもらう。続けて「テスト通知を送る」を押し、通知が届くことを確かめてもらう。

### A-8. うまくいかないとき

#### APK を作るときに「No matching variant of project :capacitor-…」と出て失敗する

- `mobile/node_modules` に、その部品（プラグイン）が入っていない。左のツリーで `capacitor-push-notifications` などに「＞」が付いていない（中身が空）のが目印。
- プロジェクトのルートで次を実行してから、Android Studio で「File」→「Sync Project with Gradle Files」を押し、同期が終わったら A-5 をやり直す。

  ```
  cd mobile
  npm install
  npx cap sync android
  ```

#### 「アプリがインストールされていません」と出る

- 相手のスマホに、以前 Android Studio の ▶（Run）で入れた**デバッグ版**が入っている。
  - デバッグ版は Android Studio が自動で作る別の鍵で署名されているため、release 版を上から入れられない。
  - 一度アンインストールしてから、入れ直してもらう。

---

## B. すでに渡している人のアプリを新しい版にする

すでにアプリを入れている人のスマホに、新しい版を上書きで入れてもらう手順です。

### 流れ

1. 配り直しが必要かを確かめる（B-1）
2. 最新のコードを取り込み、アプリに反映して、番号を上げた署名つき APK を作る（B-2〜B-5）
3. 相手に渡して上書きしてもらう（B-6）
4. 相手のスマホで反映を確かめてもらう（B-7）

### B-1. 配り直しが必要かを確かめる

| 前回 APK を渡してから変えたもの | すること |
|---|---|
| サーバー（`server.js`・`src/`）・DB だけ | develop へマージし、Render のデプロイが終われば、配ったアプリにも反映される。**配り直しは不要（ここで終わり）** |
| `public/`（画面・JS・CSS） | B-2〜B-7 で配り直す |
| Java・`AndroidManifest.xml`・`res/`（アイコンなど） | B-2〜B-7 で配り直す |

- すでに新しい版の APK を作ってある（A の手順などで作った）ときは、B-2〜B-5 を飛ばし、その APK を B-6 で渡してよい。

### B-2. 最新のコードを取り込む

プロジェクトのルートで実行する。

```
git checkout develop
git pull
```

### B-3. `public/` の変更をアプリに取り込む

プロジェクトのルートで実行する。

```
cd mobile
npm install
npx cap sync android
```

`npm install` も毎回実行する。`mobile/package.json` に部品（プラグイン）が増えたのに入れていないと、APK を作るときに「No matching variant of project :capacitor-push-notifications was found」のようなエラーで失敗する。

### B-4. バージョン番号を上げる

`mobile/android/app/build.gradle` の次の2行を変える。

```gradle
versionCode 2        // 前の番号より必ず1つ以上大きくする（配るたびに増やす）
versionName "2"      // 画面に出る版の名前。versionCode と同じ値でよい
```

- `versionCode` が前と同じか小さいと、相手のスマホで「アプリがインストールされていません」となり、上書きできない。
- `versionName` は人に見せるための名前で、更新の判断には使われない。`versionCode` と同じ値（`"2"`、`"3"`…）にしておくと、相手のスマホに入っている版（「設定」→「アプリ」→「お薬手帳」のアプリ情報に出る）を確かめやすい。`"2.0"` のように小数点を付ける必要はない。
  - `versionName` は文字列なので、`"2"` のように `"` で囲む。

### B-5. 署名つき APK を作る

1. Android Studio の「Build」→「Generate Signed App Bundle or APK…」→「APK」を選ぶ。
   - 新しい版の Android Studio では、「Build」→「Generate App Bundles or APKs」→「Generate Signed App Bundle or APK…」のように、一段下のメニューに入っている。
   - メニューが灰色で選べないときは、Gradle の同期（読み込み）が終わっていない。右下に「Importing 'android' Gradle Project」などの進み具合が出ているあいだは待つ。終わっても灰色のままなら、「File」→「Sync Project with Gradle Files」を押して、同期が終わるのを待つ。
   - APK を作るのに、スマホをパソコンにつなぐ必要はない。
2. 「Choose existing…」で、**最初に作った鍵ファイル（.jks）を選ぶ**。「Create new…」は押さない。
3. 鍵のパスワード・エイリアス（Key alias）・エイリアスのパスワードを入れる。
4. 「release」を選んで作成すると、`mobile/android/app/release/app-release.apk` ができる。
   - 成功したときは、右下の通知に「Generate Signed APK — Build completed successfully … Build variant 'release'」と出る。通知の「locate」を押すと、APK のあるフォルダが開く。
   - 下の「Build」タブが「Build android: finished」なら成功（⚠ の警告が付いていてもよい）。「Build android: failed」なら失敗で、APK はできていない（B-8 を見る）。
   - `app-release.apk` の更新日時が、今作った時刻になっていることも確かめる（古い APK を渡さないため）。

### B-6. 相手に渡して上書きしてもらう

- Google ドライブなどで `app-release.apk` を渡し、相手のスマホでタップしてインストールしてもらう。
- **アンインストールはせずに、そのまま上書きする。**
- 上書きなので、次のものはそのまま残る。設定し直す必要はない。
  - ログインの状態
  - アラームの権限（「ほかのアプリの上に重ねて表示」など、マイページの「お薬の時間のアラーム」の設定）
  - 電池の最適化の設定

### B-7. 相手のスマホで確かめてもらう

- アプリを開いて、ログインしたままになっていること
- 直した部分（画面・動き）が反映されていること

### B-8. うまくいかないとき

#### APK を作るときに「No matching variant of project :capacitor-…」と出て失敗する

- A-8 の同じ項目を見る（`npm install` と `npx cap sync android` をしてから、Gradle を同期し直す）。

#### 「アプリがインストールされていません」と出る

次のどれかが原因。

- `versionCode` を上げ忘れた（B-4）
- 違う鍵で署名した（鍵ファイルを作り直した）
- 相手のスマホに、Android Studio の ▶（Run）で入れた**デバッグ版**が入っている
  - デバッグ版は Android Studio が自動で作る別の鍵で署名されているため、release 版で上書きできない。
  - この場合だけは、一度アンインストールしてから入れてもらう。ログインとアラームの設定はやり直しになる（A-7 の設定をしてもらう）。

#### 変更が反映されていない

- `npx cap sync android`（B-3）を忘れていないか確かめる。
- B-2 で最新のコードを取り込めているか確かめる。

---

## 注意（A・B 共通）

- 鍵ファイル（.jks）とパスワードは**絶対に無くさない**こと。無くすと、同じアプリとして更新版を入れられなくなる（全員にアンインストールしてから入れ直してもらうことになる）。
- 鍵ファイルは git に入れない。パソコンを変えたときは、新しく作らず、鍵ファイルを新しいパソコンへコピーして使う。
- APK（`mobile/android/app/release/`）も git に入れない（`android/.gitignore` で除いている）。
- `versionCode` を変えた `build.gradle` は、ほかの変更と同じように feature ブランチでコミットし、develop へ PR を出す（次に作るときに前の番号が分かるようにするため）。
