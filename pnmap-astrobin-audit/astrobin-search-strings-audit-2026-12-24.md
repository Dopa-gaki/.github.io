# PNmap AstroBin検索文字列監査 2026-12-24（2026-12-25 復元版）

**原本の逐語的な写しではない。** ファイル名の原本をGitHub main・保管済み記録から探したが未発見。保存アーカイブ内の原始キューとGitHub監査を照合して復元した。旧判定・現在の厳格判定・公開設定を混同しない。

## 目的・範囲

PNmapの全4,692天体について、AstroBinの実検索で実際に撮影された対象作品を可能な限り多く、無関係・注釈だけ・別天体の画像を極力少なく表示できる検索文字列を選ぶ。代表画像の採用・登録とは独立した監査。

原始キューの生成日時：2026-12-24 17:18:35.365 UTC（翌日02:18 JST）。保存されていた summary.json の実値：priorAudited 212、additionalSu10Hold 1、priorityCount 64、extendedTotalCount 115（extendedOnly 51）、missingCount 8、partialCount 32、unreviewedAtLeast20Count 31、holdCount 5、ambiguousCount 38、titleEvidenceOnlyCount 96。これらは重なりがある区分であり加算してはならない。初期「55＋8＋1＝64」は選定時点の整理で、重複カテゴリの数をその内訳と混同しない。

## 確定した対象・内訳

- 原始64天体の完全リスト（名前/PNG/HASH/理由/初期件数）：[priority64-original-queue-2026-12-25.jsonl](priority64-original-queue-2026-12-25.jsonl)（115行中 priority_64 をそのまま抽出、64行）。
- 復元した旧42完了・残22の個別判定・モード監査：[priority64-roster-2026-12-25.md](priority64-roster-2026-12-25.md) 。
- 旧42完了＝unifiedVerified=true 22、個別監査12、assigned8うち7、large12うち1。残22＝それ以外。該当再検証比較で明示的ANY・ALL実検索を確認した旧完了は9件。残り33件について過去判定は温存するが、ANDの実検索証拠または不要とした根拠を整理する。旧42が全て現行OR/AND要求を満たすとは主張しない。
- 残22：Abell 7、Abell 33、Abell 39、Sh 2-216、PuWe 1、Abell 31、Abell 21、HFG 1、JnEr 1、M 97、Abell 6、Jn 1、Ju 1、El 1、Dr 3、Ou 2、Pa 6、Ba 1、IC 289、Hb 5、Fg 1、Lo 13。
- Museが後に採用したFg1、Lo8、Ba1、Dr3、Ou2、El1、Jn1は候補採用として別扱い。Lo8は旧42に既に含まれる。Hb5は保留。詳細は [STATUS.md](STATUS.md) と個別監査を確認。低再現率・旧未確定の確認を残した採用は厳格完了扱いしない。

## 統一手順（最新共通方針）

1. 作業開始前にmain最新版・[STATUS.md](STATUS.md)・[代表画像STATUS](../pnmap-pn-image-audit/STATUS.md)及び相手の直近報告を読み、担当・開始・対象をSTATUSへ追記してから検索する。担当が重複しないようにする。
2. 既存の検索結果・別名・対象画像IDを参照し、正確な別名、表記揺れ、PNG/PK、作者の言葉を比較。ANY(OR)・ALL(AND)・タイトル/本文限定（必要に応じ非限定）を比較する。実URL・日時・件数・確認した範囲を記録する。ALLが必要ないとする場合は、同一対象について既知の比較・全和集合を保つ理由を明記する。
3. 作品単位で target_imaged、unrelated、annotation_only_possible、unresolved を分離。対象が写ったかをタイトル・作者本文・座標/画角・原画像から確認。対象名を単に列挙しただけで実像がないものは真の対象作品に数えない。取得件数と証拠確認件数を区別し、未判定は残す。
4. 検索候補全体の真の対象作品（再現性と精度）及び取りこぼしを比較し、除外不明がある場合は保留。先頭ページだけで全数を推算しない。候補採用と厳格完了を区別する。
5. 監査はリポジトリ内に必ず保存。終了/停止時に完了・判定・監査ファイル・次回対象・停止理由をSTATUSに明記。利用上限接近時は保存して回復を待つ。今は公開検索設定を変更せず監査蓄積のみ。

## 元監査索引

- [revalidation-large12-20261225.jsonl](revalidation-large12-20261225.jsonl)
- [dot-revalidation-decisions-20261225-r18.jsonl](dot-revalidation-decisions-20261225-r18.jsonl)
- [dot-revalidation-decisions-20261225-r08.jsonl](dot-revalidation-decisions-20261225-r08.jsonl)
- [dot-revalidation-decisions-20261225-r19.jsonl](dot-revalidation-decisions-20261225-r19.jsonl)
- [dot-revalidation-decisions-20261225-r17.jsonl](dot-revalidation-decisions-20261225-r17.jsonl)
- [dot-revalidation-decisions-20261225-r14.jsonl](dot-revalidation-decisions-20261225-r14.jsonl)
- [dot-revalidation-decisions-20261225-r07.jsonl](dot-revalidation-decisions-20261225-r07.jsonl)
- [dot-revalidation-decisions-20261225-r15.jsonl](dot-revalidation-decisions-20261225-r15.jsonl)
- [dot-revalidation-decisions-20261225-r13.jsonl](dot-revalidation-decisions-20261225-r13.jsonl)
- [dot-revalidation-decisions-20261225-r16.jsonl](dot-revalidation-decisions-20261225-r16.jsonl)
- [dot-revalidation-decisions-20261225-r06.jsonl](dot-revalidation-decisions-20261225-r06.jsonl)
- [dot-revalidation-decisions-20261225-r20.jsonl](dot-revalidation-decisions-20261225-r20.jsonl)
- [revalidated-Lo12-20261225.json](revalidated-Lo12-20261225.json)
- [revalidated-Ou3-20261225.json](revalidated-Ou3-20261225.json)
- [revalidated-Lo11-20261225.json](revalidated-Lo11-20261225.json)
- [dot-revalidation-decisions-20261225-r10.jsonl](dot-revalidation-decisions-20261225-r10.jsonl)
- [revalidated-IC972-20261225.json](revalidated-IC972-20261225.json)
- [revalidated-Sp3-20261225.json](revalidated-Sp3-20261225.json)
- [dot-revalidation-decisions-20261225-r05.jsonl](dot-revalidation-decisions-20261225-r05.jsonl)
- [dot-revalidation-decisions-20261225-r09.jsonl](dot-revalidation-decisions-20261225-r09.jsonl)
- [revalidated-Lo17-20261225.json](revalidated-Lo17-20261225.json)
- [dot-revalidation-decisions-20261225-r02.jsonl](dot-revalidation-decisions-20261225-r02.jsonl)
- [revalidated-Lo5-20261225.json](revalidated-Lo5-20261225.json)
- [dot-revalidation-decisions-20261225-r03.jsonl](dot-revalidation-decisions-20261225-r03.jsonl)
- [revalidated-Lo8-20261225.json](revalidated-Lo8-20261225.json)
- [revalidated-Kn9-20261225.json](revalidated-Kn9-20261225.json)
- [revalidated-Kn26-20261225.json](revalidated-Kn26-20261225.json)
- [dot-revalidation-decisions-20261225-r01.jsonl](dot-revalidation-decisions-20261225-r01.jsonl)
- [revalidated-Hf69-20261225.json](revalidated-Hf69-20261225.json)
- [dot-revalidation-decisions-20261225-r12.jsonl](dot-revalidation-decisions-20261225-r12.jsonl)
- [dot-revalidation-decisions-20261225-r11.jsonl](dot-revalidation-decisions-20261225-r11.jsonl)
- [revalidated-Mz3-20261225.json](revalidated-Mz3-20261225.json)
- [dot-revalidation-decisions-20261225-r04.jsonl](dot-revalidation-decisions-20261225-r04.jsonl)
- [revalidation-assigned8-20261225-Lo3.json](revalidation-assigned8-20261225-Lo3.json)
- [revalidation-assigned8-20261225-Lo16.json](revalidation-assigned8-20261225-Lo16.json)
- [revalidation-assigned8-20261225-Lo6.json](revalidation-assigned8-20261225-Lo6.json)
- [revalidation-assigned8-20261225-Lo13.json](revalidation-assigned8-20261225-Lo13.json)
- [revalidation-assigned8-20261225-Pu1.json](revalidation-assigned8-20261225-Pu1.json)
- [revalidation-assigned8-20261225-Kn61.json](revalidation-assigned8-20261225-Kn61.json)
- [revalidation-assigned8-20261225-SB3.json](revalidation-assigned8-20261225-SB3.json)
- [revalidation-assigned8-20261225-Sp1.json](revalidation-assigned8-20261225-Sp1.json)

旧状態の復元に不足したもの：IC 289の単独原監査は未発見（旧担当報告に基づく数字は候補、厳格未完了）。原本Markdownは未発見。本復元版・原始64 JSONL・個別ロスターを後続の照合資料とする。作業中の最新状態は必ずSTATUSおよび担当監査で照合。
