# UptimeRobot について

（2026-12-09 作成）

## 1. UptimeRobot とは

- サイトやサーバーが動いているかを、決まった間隔で外から確かめる「死活監視」の Web サービス（https://uptimerobot.com）。
- ライブラリではないので、`npm install` やコードの変更は要らない。ブラウザで登録して、画面で設定するだけで使える。
- 無料プラン（個人・非商用）で、5分ごとの監視ができる（監視は50個まで）。

## 2. medi-watch で何に使っているか

役目は2つある。

1. **keep-alive（Render をスリープさせない）**
   - Render の無料プランは、15分ほどアクセスが無いとサーバーをスリープさせる。
   - スリープすると、サーバーの中で毎分動いている node-cron（`src/services/reminderCron.js`）も止まり、リマインド通知と、家族への「まだお薬の記録がありません」の通知が送られなくなる。
   - UptimeRobot が5分ごとに `/api/health` を開くので、サーバーはスリープしない。
2. **止まったことに気付く**
   - サーバーが応答しなくなると（Down）、登録したメールアドレスに知らせが届く。戻ったとき（Up）にも届く。

### Supabase の一時停止も防いでいる

- Supabase の無料プランは、7日ほどアクセスが無いとプロジェクトを一時停止する。
- Render が起きていれば、node-cron が毎分 DB を読むので、Supabase へのアクセスが途切れない。
- つまり、**UptimeRobot が Render を起こし続けることで、間接的に Supabase の一時停止も防いでいる**。

```
UptimeRobot（5分ごと）→ Render の /api/health → サーバーが起きている
                                              → node-cron が毎分 DB を読む → Supabase が止まらない
                                              → リマインド・家族への通知が届く
```

## 3. cron-job.org から切り替えた理由

- 2026-12-09 まで、keep-alive には cron-job.org を使っていた（`使用しているサービスについて/cron-job.org/cron-job.orgについて.docx`）。
- cron-job.org は、**失敗が続くとジョブを自動で無効にする**。2026-12-01 の朝、Render のインスタンスが約4時間止まり（503）、26回続けて失敗したため、ジョブが無効になった。
- そのあとは Render が戻っても keep-alive が再開せず、サーバーは7日間眠り続けた。その間、通知は1件も送られず、最後には Supabase のプロジェクトまで一時停止した。
- UptimeRobot は、**失敗が続いても監視を止めず、サーバーが戻れば自動でまたアクセスする**。そのため、同じことが起きても、Render が戻った時点で keep-alive も戻る。
- 詳しい経緯は `使用しているサービスについて/cron-job.org/自動で無効になったときの原因と対処.md`。

| | cron-job.org | UptimeRobot（無料） |
|---|---|---|
| 失敗が続いたとき | ジョブを止める（手で戻すまで再開しない） | 止めない（戻れば自動で再開） |
| 止まった・戻ったの知らせ | 無効にしたときにメール | Down・Up のたびにメール |
| 止まっていた時間の記録 | 直近の実行履歴だけ | 稼働率（%）と停止の履歴が残る |
| 間隔 | 1分ごとまで | 5分ごと |
| 失敗したときの応答の中身 | ヘッダー・本文まで見られる | 状態コード程度 |

## 4. 設定の内容

| 項目 | 設定 |
|---|---|
| 監視の種類 | HTTP(s) |
| URL | `https://medi-watch.onrender.com/api/health` |
| 間隔 | 5分 |
| 通知先 | 登録したメールアドレス |

- `/api/health` は `server.js` にあり、DB を使わずに `{"status":"ok", "time": ...}` を返すだけの軽い URL。
- 設定の確かめ方・直し方: ダッシュボード（https://dashboard.uptimerobot.com/monitors）で、監視の行の右端の「…」→「Edit」。

## 5. 止まったという知らせ（Down）が届いたら

1. **Render の状態を見る**
   - ブラウザで `https://medi-watch.onrender.com/api/health` を開く。
   - https://status.render.com で、Render 全体の障害が出ていないかを見る。
   - Render のダッシュボードで medi-watch の「Events」「Logs」を見る（Logs は数日で消えるので、知らせが届いたその日のうちに見る）。
2. **Supabase の状態を見る**
   - https://supabase.com/dashboard で medi-watch のプロジェクトを開き、「Project "medi-watch" is paused」と出ていたら「Resume project」を押す。
3. **Up の知らせが届くのを待つ**
   - Render の基盤側の停止なら、こちらで何もしなくても戻ることが多い。戻れば UptimeRobot が自動で Up にする（keep-alive の操作は要らない）。
4. Up に戻ったあと、Render のサイトを開いてログインできることを確かめる。

- 調べ方の詳細は `使用しているサービスについて/cron-job.org/自動で無効になったときの原因と対処.md` の3章・4章。

## 6. 気を付けること

- **`/api/health` が Up でも、アプリが使えるとは限らない。** `/api/health` は DB を使わないので、Supabase が一時停止していても 200（Up）を返す。ログインできないなどのときは、Supabase も見る。
  - DB まで確かめるヘルスチェックを作ることは、今後の課題として `後でできるようにしたいこと/サーバーが止まっても通知が止まったことに気付けるようにする.md` に記録している。
- **Render が止まること自体は防げない。** UptimeRobot は、止まったあとに自動で戻ることと、止まったことに気付くことを助けるだけである。Render の無料インスタンスは、Render の都合で止まることがある。実際に使ってもらう段階では、Render を有料のインスタンス（Starter など）にすることを考える。
- **使う時間は月750時間に収まる。** Render の無料プランはワークスペース全体で月750時間まで動かせる。medi-watch だけを24時間動かすと、30日の月で720時間、31日の月で744時間なので収まる。ただし、同じワークスペースに**ほかの無料のサービスを作ると超える**おそれがある。
- **無料プランの条件は変わることがある。** 監視の間隔や、商用で使えるかどうかなどは、UptimeRobot の料金のページで確かめる。
- ネイティブ版（Android アプリ）の端末のアラームは、端末の中だけで鳴るので、Render が止まっていても鳴る。止まるのは、ブラウザ版へのリマインドと家族への通知である。

## 参考

- UptimeRobot: https://uptimerobot.com
- Render「Deploy for Free」（無料プランの制限）: https://render.com/docs/free
- Render のステータス: https://status.render.com
