# AstroBin検索最適化：共通再開台帳（GPT/dots・Muse）
更新：2026-12-25 21:59 JST。優先64天体のみ、完了43、未完21、他タスク停止。公開PNmap設定変更なし。

## 再開方法（どちらか片方のみでも続行可能）
1. main最新版とこのRESUME、[STATUS](STATUS.md)、[代表画像STATUS](../pnmap-pn-image-audit/STATUS.md)、[共通判定基準](../PNMAP_AI_HANDOFF.md)、[軽量品質ゲート](QUALITY_GATE.md)を確認。
2. [優先64原始キュー（HASH一意）](priority64-original-queue-2026-12-25.jsonl)、[旧42/残22一覧・元監査リンク](priority64-roster-2026-12-25.md)、[旧監査復元版](astrobin-search-strings-audit-2026-12-24.md)、[42件OR/AND補完完了](dot-legacy-and-supplement-20261225.md)を正本として利用。
3. 下表の「停止/保留」は、担当が不在でも別側が再開可能。開始前に最新STATUSで担当が作業中でないことを確認し、新担当と開始日時を追記してから着手。作業中・受領待ちの対象は相手側の最新状態を確認してから再割当。不在・上限停止が確認できれば他方が引継ぎ、元担当は復帰時に最新STATUSを読み直す。
4. 既存監査にあるカードID・判定・確認範囲は再利用。次に未確認の差分・ページのみ作業。各バッチの詳細を一意ファイル名でGitHubに保存。停止時も監査パス、最後に確認したページ/ID、次対象、理由をSTATUSへ追記し、この表を更新。更新直前に最新blob SHA/本文を取得して既存追記を保持、競合は再読・統合。監督は[QUALITY_GATE](QUALITY_GATE.md)と[機械チェック](check-quality-gate.py)、不一致・不足・少数サンプルだけ確認する。
5. 途中成果は未完と区別し、保留・未確認を無理に完了加算しない。利用上限が近いときは保存後回復まで待つ。ユーザー報告は数件まとめ、完了/残数/重要変更のみ。

## 未完21（最新順に追記されるSTATUSが常に優先）
| HASH | 天体 | 担当・状態 | 保存監査 / 次の具体的再開点 |
|---:|---|---|---|
| 753 | Abell 7 | dots A停止・保留 | [r21](dot-revalidation-Abell7-20261225-r21.md) OR105/限定48/AND32、差57の視野近傍確認。|
| 786 | Abell 33 | dots A停止・保留 | [r21](dot-revalidation-Abell33-20261225-r21.md) OR172/AND82、合集3等確認・別名比較。|
| 432 | Abell 39 | dots A停止・保留 | [r21](dot-revalidation-Abell39-20261225-r21.md) 主名OR491全カード確認、OR/AND差と95非明示分類。|
| 668 | Abell 6 | dots A作業中 | [r22候補](dot-revalidation-Abell6-20261225-r22-candidate.md) 限定323→324（追加8tkpdh）、ALL128、広605中500、残105・未判定差分。|
| 692 | PuWe 1 | dots B作業中 | [Chrome監査](dot-revalidation-PuWe1-20261225-chrome.json) 限定ANY122/ALL0、限定4別対象確認、広域のみ20件の信号差分（nfx4t0等）。|
| 690 | Sh 2-216 | dots B停止・保留 | [部分](dot-revalidation-Sh2-216-20261225-b-partial.json) 限定322中200、残122取得・6不明・比較。|
| 761 | Abell 31 | dots B停止・保留 | [部分](dot-revalidation-Abell31-20261225-b-partial.json) 限定483中200、残283・2不明・比較。|
| 739 | Abell 21 | dots B停止・保留 | [部分](dot-revalidation-Abell21-20261225-b-partial.json) 限定881中200、残681・Medusa Nebula候補。|
| 1125 | Lo 13 | dots C保留 | [監査](revalidation-group-c-20261225-Lo13.md) OR186全タイトル、限定2/2、ALL0、広角近傍差分。|
| 671 | IC 289 | dots C保留 | [監査](revalidation-group-c-20261225-IC289.md) 限定51と既知差・近傍7分類、広域1103うち先頭100のみ。|
| 669 | HFG 1 | dots C停止・保留 | [監査](revalidation-group-c-20261225-HFG1.md) 限定379→385(+6、旧保持)、広域174・曖昧タイトル分類。|
| 697 | JnEr 1 | dots C停止・保留 | [監査](revalidation-group-c-20261225-JnEr1.md) 限定ANY797表示、Load moreタイムアウト。ページ単位で続き。|
| 681 | M 97 | dots C停止・未着手 | [旧large12](revalidation-large12-20261225.jsonl)、旧広域4421/限定2754、大型監査分割。|
| 4408 | Ju 1 | dots作業中 | [r21](dot-revalidation-Ju1-20261225-r21-partial.md)、[限定897全ID](dot-revalidation-Ju1-20261225-r21-restricted-ids.txt)、[広域先頭700](dot-revalidation-Ju1-20261225-r21-broad-partial-ids.txt)。[r22広域924全ID](dot-revalidation-Ju1-20261225-r22-broad-ids.txt)、限定897差27、個別分類中。|
| 1309 | Hb 5 | Muse候補・厳格保留 | [Muse](hb5-revalidation-20261225.md)、[既存実写7](Hb5-20261225-restored.json)。ネイティブANY/ALL URL+IDと広域差分140の近傍分類・候補精度改善。|
| 896 | Fg 1 | Muse停止・保留 | [既存5実写](Fg1-20261225-restored.json)、[r11](dot-revalidation-decisions-20261225-r11.jsonl)。既知5を保持するOR/AND候補。|
| 706 | Ba 1 | Muse停止・保留 | [r10](dot-revalidation-decisions-20261225-r10.jsonl) 既知6、広域191未確認。|
| 31969 | Dr 3 | Muse停止・保留 | [r14](dot-revalidation-decisions-20261225-r14.jsonl)、広域曖昧・既知作品の照合。|
| 10956 | Ou 2 | Muse停止・保留 | [r16](dot-revalidation-decisions-20261225-r16.jsonl)、既知28、広域167と個別c5u97p。|
| 33569 | El 1 | Muse停止・保留 | [r17](dot-revalidation-decisions-20261225-r17.jsonl)、既知3、近傍11と差分。|
| 613 | Jn 1 | Muse停止・保留 | [r18](dot-revalidation-decisions-20261225-r18.jsonl)、広域148・限定220の既知実写差、全IDの照合。|

## 停止事情
dots A/B/Ju1は巨大DOM/Load moreの連続タイムアウト、Bのフィルタ編集はログイン要求。無理に再試行・アクセス制限回避せず保存済み。Museへ21:44に上記6件をアプリで直接送信済、受領は最新STATUSで確認。双方の上限が近い場合は停止・回復待ち。初回作業の割当、追加進捗、保留理由をSTATUSに記録する。

### 21:48追記
- Muse6件のファイル `claude-revalidation-Fg1-20261225.md` 等（Ba1,Dr3,Ou2,El1,Jn1同形式）はmain保存済み。公開検索403、既存実測の再整理に留まり新規実検索なし。候補・保留として、回復後には既存未検証差分のみ再開。承認は当該監査6ファイル＋STATUSに限定して内容を確認後実施済み。
- dots CもLo13/IC289/HFG1/JnEr1保存停止・M97未着手。cloud DOMタイムアウト。すべて停止時の根拠・差分は上記監査に保存済み。クラウド回復後は全件ロードではなく小ページに分けて必要差分から検証し、利用上限が近いなら待つ。別経路でアクセス制限を迂回しない。42/64完了、22残（厳格）。

### 21:59 追記（最新）
- Pa6（HASH4354）は厳格検索最適化完了。OR61=60T+1U（信号未判定だが候補比較には影響なし）、ALL4ID・実URL補完済。 [監査](dot-pa6-r22-final-20261225.md) b9a44e36。計43/64、残21。
- Mac Chrome正常に使える。各dots担当/Museは独立タブ、同一タブ競合禁止、問題時は並列数縮小。A Abell6、B PuWe1、Ju1、C IC289差分を進め、Museは前回7件（Fg1等）を通常Chrome実検索中。STATUSの最新更新を優先。公開設定変更なし。
