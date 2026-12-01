---
slug: brand-your-app
id: npc9z9wtd38f
type: challenge
title: "\U0001F3A8 ラボ 1: アプリのブランディング"
teaser: アプリを自分仕様に変更し、AI が書いたサマリー付きのプルリクエストでリリースします
tabs:
- id: xj7hizbtgyog
  title: Harness
  type: browser
  hostname: harness
- id: ivfp7olejtxf
  title: エディター
  type: code
  hostname: sandbox
  path: /root/sda-showcase
- id: 7btnxh6ymfms
  title: コミット
  type: service
  hostname: sandbox
  port: 8020
- id: 6ewmonvagfuo
  title: ラボ認証情報
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: nxihxpekumvt
  title: Harness（新しいウィンドウ）
  type: website
  url: https://app.harness.io/ng/account/UL037itkT6SA3IDdIIXWcQ/main-dashboard
  new_window: true
difficulty: basic
timelimit: 720
enhanced_loading: null
---

<style type="text/css" rel="stylesheet">
hr.cyan { background-color: cyan; color: cyan; height: 2px; margin-bottom: -10px; }
h2.cyan { color: cyan; }
</style><h2 class="cyan">ラボ 1: アプリのブランディング</h2>
<hr class="cyan">
<br>

アプリ **sda-showcase** は、**Harness Code** の Git リポジトリにあります。アプリには 2 つのタイプがあります。

| タイプ | 内容 |
|---|---|
| `ticker` | トレーディングフロア向けのボード。FX と暗号資産のリアルタイム相場、各拠点の時計、流れるティッカーテープを表示します |
| `billboard` | チームのメッセージを流す LED 電光掲示板 |

変更できる項目はすべて `showcase.yaml` という 1 つのファイルにまとまっています。このラボでは、実際のチームと同じように、ブランチを切ってプルリクエスト経由で変更します。

showcase.yaml を編集する
===

ファイルは **エディター** タブで編集します。このエディターはお使いのブラウザで動くので、日本語入力も絵文字の貼り付けもそのまま使えます。

1) **エディター** タブを開き、`showcase.yaml` をクリックします
2) 自分仕様に変更します。少なくとも `name` は変更してください。日本語の名前も使えます。例えば次のような変更ができます。
   - `flavor: billboard` にして、チーム向けの `message` を設定する
   - 自分のデスクで扱う `symbols`（最大 8 個）
   - 新しい `accent` カラー（`"#D7282F"` のように引用符で囲む）
   - `emoji` を変更する: 絵文字をそのまま貼り付けるか（🚀 など）、名前で指定します（`fire`、`tada`、`unicorn`、`chart`、`trophy` など）
3) `version` を `1.1.0` に上げます
4) 保存します（Mac は **⌘S**、Windows は **Ctrl+S**）

> [!IMPORTANT]
> `accent` カラーの引用符は消さないでください。YAML では、引用符で囲まれていない `#` 以降はコメントとして扱われます。

ブランチにコミットする
===

1) **コミット** タブを開きます。保存した `showcase.yaml` の内容が表示されます。表示されない場合は、ページを再読み込みしてください
2) **新しいブランチを作成してコミットする** を選択し、ブランチ名は `brand-my-app` のままにします
3) コミットメッセージを入力し（日本語でもかまいません）、**コミット** をクリックします

ファイルに問題がある場合（YAML の書式、`version` の形式など）は、コミットせずに理由を表示します。エディターで修正して保存し、もう一度 **コミット** をクリックしてください。

プルリクエストを作成する
===

1) **Harness** タブで **Code Repository** → **sda-showcase** を開き、**Pull Requests** をクリックします
2) **New Pull Request** をクリックし、`brand-my-app` から `main` へのプルリクエストを作成します
3) 説明欄の AI ボタン（⚡ の稲妻アイコン）をクリックすると、AI がサマリーを書きます。内容を確認し、必要に応じて編集してください
4) **Create pull request** をクリックします
5) **Squash and merge** をクリックし、**Confirm** をクリックします

> [!NOTE]
> **AI サマリーが役立つ理由:** 誰も説明を書かなかった変更も含め、すべての変更について、レビュー担当者がわかりやすい説明を受け取れます。今日のワークショップでエージェントが最初に登場するのがここです。この先もパターンは同じで、エージェントが下書きし、あなたがレビューして判断します。

プルリクエストがマージされたら **Check** をクリックします。
