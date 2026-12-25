# 全4,692 HASH再開カバレッジ（2026-12-26 02:40 JST）

[機械可読再開キュー](catalog-coverage-resume-4692-20261226-0240.json) commit 2db3e08．Snapshot STATUS `52c277a0b9643bb1ba87363f6eb635f9a262d550`、ledger blob `bd046ca3d0c58eb75e5f2361a339c4a328f9a180`。現在進行中の作業を含むため使用前に最新の両STATUS・台帳を照合。

|排他的状態|件数|
|---|---:|
|確定|1481|
|HOLD（台帳N記録あり）|94|
|HOLD（欠測、0ではない）|27|
|現検索割当|20|
|Muse予約・配信未確認|5|
|未登録固定検索候補|2749|
|旧証拠再利用待ち|143|
|原典・同定待ち|172|
|固定リスト外|1|
|合計・一意|4692|

確定N=0 1345、正値69、台帳N欄なし67（優先64等の検索語選択）。HOLD121。固定入力・候補は実測・確定加算なし。

## 未登録固定候補
- [fast-path-numeric-longterms551-20261226.json](fast-path-numeric-longterms551-20261226.json)：549
- [fast-path-numeric-complex-review276-20261226.json](fast-path-numeric-complex-review276-20261226.json)：258
- [fast-path-numeric-next500-20261226.json](fast-path-numeric-next500-20261226.json)：500
- [fast-path-numeric-balanced120-20261226.json](fast-path-numeric-balanced120-20261226.json)：21
- [fast-path-numeric-alias-review464-20261226.json](fast-path-numeric-alias-review464-20261226.json)：447
- [fast-path-numeric-remaining-medium-20261226.json](fast-path-numeric-remaining-medium-20261226.json)：634
- [fast-path-numeric-priority500-20261226.json](fast-path-numeric-priority500-20261226.json)：255
- [fast-path-numeric-priority200-20261226.json](fast-path-numeric-priority200-20261226.json)：7
- [fast-path-rp-source-recovery13-20261226.json](fast-path-rp-source-recovery13-20261226.json)：9
- [fast-path-rp-remaining69-review-20261226.json](fast-path-rp-remaining69-review-20261226.json)：69

旧未処理33件の詳細はJSON `oldUncredited`：priority200 row31–37の7件（3126はMuseの0報告のURL等不足）、balanced120 row36–40旧Muse5、99–100/107–110未試行6、111–120 block12 10、priority300 Muse13b5。最後の5は配信未確認、重複割当禁止。

原典待ち172＝数値37・RP130・その他5。4 RPJ異常は正式RPのみ安全、厳格確定保留。HASH5128 PN G281.3-34.5 は唯一固定ファイル外、正本3表記のURL候補をJSONに付した（観測null）。7249/7334/7544は台帳名空欄だが固定入力の正本名存在、メタデータ訂正のみ。A4428はHOLD内のオフライン同定割当、B10/Ju1 5/Pa6 5は実検索割当。外部検索・公開変更なし。