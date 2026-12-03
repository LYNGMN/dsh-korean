# 検索

Exa・Brave・Naver・Kakao (Daum)・You.com・Parallel・Keenable・Tavily・TinyFish・Jina・Firecrawl・Bing の 12 種類の Web 検索エンジンを DSH に統合し、設定順に試す **自動検索（`auto`）**、Naver＋Kakao の韓国向け複合検索（`korea`・`korea-group`・`korea-seq`）、`/` メニューの検索グループ（`/search`・`/exa`・`/brave`）、会話ごとの **検索** ボタンを提供します。

Exa・Brave・DeepSeek の公式プラグインではありません。

## 使い方

1. DSH のプラグイン画面で **検索** をオンにします。
2. 詳細ページで既定の Web 検索エンジン（初期値 `auto`）、**自動エンジンの順序**、各エンジンの API キーと **1 回あたりの取得件数** を設定します（再起動不要で次の検索から反映）。
3. 通常のチャットで質問すると設定エンジンで検索され、今回だけエンジンや件数を変えたい場合は `/` メニューの **検索** グループから `/search`・`/exa`・`/brave` を選びます。
4. 入力欄下の **検索** ボタンで、その会話だけのエンジン固定や検索の一時オフができます（再起動すると `auto` に戻ります）。入力欄に `/search off` と打ってもその会話だけ検索ツールが外れ、`/search on` で戻り、`/search` の後に空白を入れて Enter を押すと現在の状態を表示します。

入力できるコマンド例：

- `/search ko Seoul weather` — Naver と Kakao を同時検索（共通結果を優先）
- `/search naver 30 Seoul weather` — 今回のみ Naver で最大 30 件取得
- `/search exa max Seoul weather` — 今回のみ Exa の最大件数（100 件）で検索
- `/exa Seoul weather`・`/brave 10 Seoul weather` — Exa または Brave を単体指定
- `/search off`・`/search on` — この会話だけ検索ツールを外す・戻す（`/search` の後に空白を入れて Enter で現在の状態）

## できること

| 操作 | 内容 | ツール・コマンド |
|---|---|---|
| 自動順次検索 | **自動エンジンの順序** でチェックされたエンジンを上から順に試し、失敗・0 件・上限到達（402/429）時は次へ進みます。キー必須で未設定のエンジンはスキップします。 | `web_search`（既定 `auto`）/ `/search auto` |
| 12 エンジン個別検索 | キー不要 6 種（`you`・`parallel`・`keenable`・`tavily`・`firecrawl`・`bing`）とキー必須 6 種（`exa`・`brave`・`tinyfish`・`jina`・`naver`・`kakao`）を直接呼び出します。 | `engine_search`、`exa_search`、`brave_search` |
| 韓国複合検索 | Naver と Kakao を同時検索して共通 URL を先頭に並べる `korea`（`ko`）、エンジン別の `korea-group`（`ko-group`）、順番実行の `korea-seq`（`ko-seq`）を提供します。 | `/search ko`、`/search ko-group`、`/search ko-seq` |
| `/` メニュー単発検索 | 質問の前にエンジンと件数（`1`〜`100` または `max`）を指定し、送信後は `検索 · エンジン` チップに折りたたみます。 | `/search`、`/exa`、`/brave` |
| 会話ごとの検索切替 | 現在の会話のみ `web_search` エンジンを固定するか、検索ツールをオフにして `web_fetch`（指定ページ閲覧）のみ残します。 | 入力欄下の **検索** ボタン、`/search off`・`/search on`・`/search`（状態） |

検索クエリを外部検索エンジン API へ送信し、順序・件数・API キーのみを DSH 設定と資格情報ストアに保存します。

## 制限事項

- **数量・サイズ**：既定の取得件数は 10 件（`DEFAULT_COUNT: 10`）、コマンドでは `1`〜`100` または `max` を指定でき、各エンジンの上限に丸められます（Exa・Naver・Firecrawl・キーあり You.com は最大 100 件、Kakao・Keenable・キーなし You.com は最大 50 件、Brave・Tavily・Jina・キーあり Parallel は最大 20 件、TinyFish・Bing・キーなし Parallel（固定）は最大 10 件）。Exa のハイライト抜粋は既定 400 文字（上限 2,000）、コマンド引数は最大 4,000 文字（`MAX_ARGS`）です。
- **呼び出し制限**：各エンジンの目安上限は You.com（キーなし 100 回/日、キーあり 60 日間約 2 万回）、Keenable（キーなし IP あたり 1,000 回/時、キーあり月 10 万回）、Naver（25,000 回/日）、Kakao（30,000 回/日）、TinyFish（12,000 回/日・毎分 30 回）、Tavily（キーなし少量、無料キー月 1,000 クレジット）、Firecrawl（キーなし IP ごと少量、キーあり月 1,000 クレジット・最大 500 回）、Exa（月 $10 分約 1,400 回）、Brave（月 $5 分約 1,000 回）、Jina（新規 1,000 万トークン約 1,000 回）、Parallel（キーなし個人少量、カード登録月 $5 約 5,000 回）、Bing（固定上限なし、高頻度アクセスはブロックや認証画面になる場合あり）。`auto` で 402/429（またはキーなし Firecrawl の 403）が出ると 10 分間（`QUOTA_COOLDOWN_MS`）休止し、1 エンジンあたりのタイムアウトは 20 秒（1〜60 秒）、`auto` 全体の予算は 50 秒（`AUTO_BUDGET_MS`）です。
- **ログイン・権限**：Exa・Brave・TinyFish・Jina・Naver（`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`）・Kakao（`KAKAO_REST_API_KEY`、REST API キーのみ対応）はキー必須で、未設定時は `auto` からスキップされます。You.com・Parallel・Keenable・Tavily・Firecrawl・Bing はキーなしで動作します。資格情報ストアが読み取り専用の場合は画面から保存できません。
- **データ鮮度**：各外部検索エンジンが検索時点で返すリアルタイムの Web 検索結果を取得します。`/search` コマンドの件数許可（`createCountGrants`）は 30 分間（`COUNT_GRANT_MS`）有効です。
- **非対応機能**：検索コマンド行（`/search`・`/exa`・`/brave`）にはファイルを添付できません。会話ごとの **検索** ボタンの状態はメモリ上のみで、DSH 再起動で `auto` に戻ります（DSH の Web 検索が別プラグインのエンジンを使っている場合は固定が効きません）。Bing の認証画面（CAPTCHA）は回避せずエラーとして扱います。キーなし Firecrawl は VPN/プロキシ環境で 403 になる場合があります。`/search off`・`/search on` の行には質問を付けられず、オフの状態もメモリ上のみのため DSH 再起動で再びオンになります。
- **サービス状態**：各サービスの無料枠や API 仕様は予告なく変更される場合があります（Naver は 2026-07-31 以降の NAVER API HUB を優先し、旧キーでの 401/403 時は `openapi.naver.com` へフォールバック）。
- **費用**：プラグイン自体は無料です。キーなし・無料枠内は無料で利用できますが、超過分や従量課金（Exa の 10 件超、キーあり Parallel の 10 件超、Firecrawl の 10 件あたり 2 クレジット、Jina トークン消費）は各アカウントに課金されます。
- **プライバシー・保存**：検索語は選択した外部エンジンへ送信されます。API キーは DSH 資格情報ストアに保存され（Exa・Brave は `~/.dsh/exa-api-key`・`~/.dsh/brave-api-key` と環境変数も参照）、エラー時は `***` でマスクされ、`/api/dsh-search/*` には露出しません。順序（`autoOrder`）と件数（`counts`）は DSH プロファイルに保存され、会話モードと休止状態はメモリのみに保持されます。
- **地域・言語**：地域制限はありませんが、キーなし Firecrawl や Bing は回線環境により挙動が変わる場合があります。UI・コマンド案内は 9 言語対応で、Bing の既定マーケットは `ko-KR`、セーフサーチ既定は `moderate` です。
- **ネットワーク**：外部検索エンジンへの通信のためインターネット接続が必須です。オフライン時は失敗します。

## 設定

| キー | 既定値 | 内容 |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | `auto` で試すエンジンと順序 |
| `count` / `counts` | `10` | エンジン別の既定取得件数（上限内に丸め） |
| `timeoutMs` | `20000` | エンジンごとのタイムアウト（ミリ秒、1,000〜60,000） |
| `bingMarket` | `'ko-KR'` | Bing の `mkt` と `Accept-Language` |
| `safeSearch` | `'moderate'` | Brave・Bing のセーフサーチ（`off`・`moderate`・`strict`） |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Exa 検索タイプと抜粋文字数（最大 2,000） |

## 無効化・削除

- 一時停止：DSH プラグイン画面で **検索** をオフにします。`web.searchProvider` が本プラグインのエンジンを指している場合は **設定 → Web 検索と取得** で別エンジンに切り替えてください。
- 削除：`./install.sh --remove` またはプラグイン画面から削除します。資格情報ストアおよび `~/.dsh/exa-api-key`・`~/.dsh/brave-api-key` のキーは手動削除するまで残ります。
