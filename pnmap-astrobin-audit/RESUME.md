# AstroBin検索最適化：共通再開台帳（GPT/dots・Muse）
更新：2026-12-26 00:19 JST。優先64/64検索語選択完了、全4,692へ移行。現台帳565確定、65保留（630一意HASH）。以下の旧スナップショットより最新STATUSを優先。他作業停止・公開設定変更なし。

## 再開方法（どちらか片方のみでも続行可能）
1. main最新版とこのRESUME、[STATUS](STATUS.md)、[代表画像STATUS](../pnmap-pn-image-audit/STATUS.md)、[共通判定基準](../PNMAP_AI_HANDOFF.md)、[軽量品質ゲート](QUALITY_GATE.md)を確認。
2. [優先64原始キュー（HASH一意）](priority64-original-queue-2026-12-25.jsonl)、[旧42/残22一覧・元監査リンク](priority64-roster-2026-12-25.md)、[旧監査復元版](astrobin-search-strings-audit-2026-12-24.md)、[42件OR/AND補完完了](dot-legacy-and-supplement-20261225.md)を正本として利用。
3. 下表の「停止/保留」は、担当が不在でも別側が再開可能。開始前に最新STATUSで担当が作業中でないことを確認し、新担当と開始日時を追記してから着手。作業中・受領待ちの対象は相手側の最新状態を確認してから再割当。不在・上限停止が確認できれば他方が引継ぎ、元担当は復帰時に最新STATUSを読み直す。
4. 既存監査にあるカードID・判定・確認範囲は再利用。次に未確認の差分・ページのみ作業。各バッチの詳細を一意ファイル名でGitHubに保存。停止時も監査パス、最後に確認したページ/ID、次対象、理由をSTATUSへ追記し、この表を更新。更新直前に最新blob SHA/本文を取得して既存追記を保持、競合は再読・統合。監督は[QUALITY_GATE](QUALITY_GATE.md)と[機械チェック](check-quality-gate.py)、不一致・不足・少数サンプルだけ確認する。
5. 途中成果は未完と区別し、保留・未確認を無理に完了加算しない。利用上限が近いときは保存後回復まで待つ。ユーザー報告は数件まとめ、完了/残数/重要変更のみ。

## 未完20（最新順に追記されるSTATUSが常に優先）
| HASH | 天体 | 担当・状態 | 保存監査 / 次の具体的再開点 |
|---:|---|---|---|
| 753 | Abell 7 | dots A停止・保留 | [r21](dot-revalidation-Abell7-20261225-r21.md) OR105/限定48/AND32、差57の視野近傍確認。|
| 432 | Abell 39 | dots A停止・保留 | [r21](dot-revalidation-Abell39-20261225-r21.md) 主名OR491全カード確認、OR/AND差と95非明示分類。|
| 668 | Abell 6 | dots A作業中 | [r22候補](dot-revalidation-Abell6-20261225-r22-candidate.md) 限定323→324（追加8tkpdh）、ALL128、広605中500、残105・未判定差分。|
| 692 | PuWe 1 | dots B保留 | [追加](dot-revalidation-PuWe1-20261225-b-details.json) 限定122=118明示+4F、ALL0、広差20の視野/信号未同定。|
| 690 | Sh 2-216 | dots B保留 | [Chrome監査](dot-revalidation-Sh2-216-20261225-b-chrome.json) 限定322全ID、287明示35U、ALL0、広1296差。|
| 761 | Abell 31 | dots B保留 | [Chrome監査](dot-revalidation-Abell31-20261225-b-chrome.json) 限定483全ID、444明示39U、ALL0、広875差分。|
| 739 | Abell 21 | dots B停止・保留 | [部分](dot-revalidation-Abell21-20261225-b-partial.json) 限定881中200、残681・Medusa Nebula候補。|
| 1125 | Lo 13 | dots C保留 | [監査](revalidation-group-c-20261225-Lo13.md) OR186全タイトル、限定2/2、ALL0、広角近傍差分。|
| 671 | IC 289 | dots C保留 | [r22](revalidation-group-c-20261225-IC289-r22.md) 広1103全タイトル、限定52=41T+11F、旧51全保持、広差1051未判定。|
| 669 | HFG 1 | dots C停止・保留 | [監査](revalidation-group-c-20261225-HFG1.md) 限定379→385(+6、旧保持)、広域174・曖昧タイトル分類。|
| 697 | JnEr 1 | Ju1担当作業中 | [r21](revalidation-group-c-20261225-JnEr1.md) Macで広880/限定797全ID、差83、別名と実画像差分検証中。|
| 681 | M 97 | dots C停止・未着手 | [旧large12](revalidation-large12-20261225.jsonl)、旧広域4421/限定2754、大型監査分割。|
| 4408 | Ju 1 | dots保留・再割当可 | [r22](dot-revalidation-Ju1-20261225-r22.md) 広924/限定897全ID、差27=19強証拠2F6U、広維持。限定697分類・不明差・信号確認。|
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

### 22:08 最新
- Abell33（786）厳格完了、監査 [r22-final](dot-revalidation-Abell33-20261225-r22-final.md) 0164c9a。旧172→173、実写161保持、Uは採否非影響。43→44完了、残20。
- Muse [Chrome中間7件](chrome-diff-7objects-20261225-2151.md) は誤PNG/PK混入を監督発見。正本HASH/PNG確認再指示済み、採用不可の結果は完了に数えない。Museの小バッチは継続、STATUS集約はdots側に一本化し競合を減らす。
- 作例0件でも将来投稿を拾う正しい別名・表記差のORを残す。[QUALITY_GATE](QUALITY_GATE.md) に追加。今の0件を理由に正しい別名を削らない。

### 22:32 JST 最新担当更新（上記の旧状態に優先）
- 厳格確定44/64：追加はPa6、Abell33のみ。残20。公開設定変更なし。他のタスクはすべて保留。
- Museは既存7件を担当中。El1 11件原画信号は全U（aa6f380/34e5474）、Fg1 5件は0T/0F/4A/1U（ad48d4d）、厳格加算0。新担当A Ba1（広211）・B Ou2（広187）を並行試験、共通 [baseline](muse-baseline-queries-20261225.json) 80b87ef。Fg1/El1/Dr3/Jn1/Hb5はMuseの未完担当。直接報告未確認、監査に報告保存。許可は指定監査保存のみ必要時に確認。
- 22:32 dots A Abell39（r22-stop 87a3081、残6U）、Ju1 Ju1（r22 ae8986d,924/897）、B PuWe1（b-details 155ab0a,142/122）、C Lo13（r22 15a9ccf）再開。他は次表の保留。最適な検索語確定を目的とし、既知Tを保持、確定Fのみ減らせる実検索候補を優先、すべての比較候補に共通のUは採否に影響しないと論証できれば原画再確認不要。正規別名・表記揺れは将来用に保持。判断根拠不足は厳格HOLD。ネイティブURL/IDs、採否根拠を保存。
- 残りdots保留の最新監査：Abell7 6cc01ee＋9aaa457（111/54・56U）、Abell6 [r23](dot-revalidation-Abell6-20261225-r23.md) 42e9438（限定337・広605・268U・subject外29U）、Abell31 c418eea＋7998114（限定488・広905）、Sh2-216 6593b2f（限定322・広1296）、Abell21 626b347＋8205100（1233/1084、後者は既知T喪失）、IC289 169d4ce（52/1103）、HFG1 dabbde0（412=363T+31F+18U）、JnEr1 4b9421b（拡張917、旧880/849保持）、M97 4a34b6c（限定3084/広4429、追加ロード障害、再試行連発禁止）。
- 具体的監査・担当／停止は最新 [STATUS](STATUS.md) に随時追記、他方の担当と重複しない。上限時に保存し回復を待つ。

### 22:50 JST 最新
- 厳格検索語確定48/64：従来42＋Pa6・Abell33・Abell7・Abell39・Abell6・Ju1。残16。Abell7 4151321 広106、Abell39 b626096 広538、Abell6 20c99f0 広606、Ju1 6c437f6 広1486。各確定は候補の比較・採否であり全画像信号確認の意味ではない。既存Uで採否が変わらないものは別監査に保持。公開未変更。
- [FAST_PATH](FAST_PATH.md) 全4692一意HASH/PNGの8つの候補seedファイルと既存PNmap URL生成方式を整理、全読戻し済。新規検索完了とは別、優先64残16先行。正規別名を自動生成した候補は実検索で確認。旧監査参照付き優先外186件、未監査候補4442件。Museとの直接通知テスト成功、GPTからの指示はMuseタイムラインへ、Museからの質問・承認待ち・報告はDot会話への通知。既存Muse担当7（Dr3/Jn1 2並列進行、Ba1/Ou2/Fg1/El1/Hb5保留）継続。
- 未完dots9件：Sh2-216（328限定 a9043e6、正規名単独1287）、PuWe1（広142/限定122 8d5f3518）、Abell31（広905正規語増加、限定488 12cca11）、Abell21（1087は既知2T漏れ、広1233を暫定維持 060ca1e）、HFG1（412維持 27574a7）、JnEr1（917 4b9421b）、M97（3084/4429 4a34b6c）、IC289（C進行中）、Lo13（186 1b2cc37）。[STATUS](STATUS.md) 最新6e1aa23を正本。監査を再利用し決定に効く比較のみ。


## 23:04最新（上の旧台帳より優先）
優先64確定50/64、14残。Abell7/39/6、Ju1、JnEr1、Sh2-216は検索選択確定済（全画像完全判定とは別）。残はPuWe1、Abell21、Abell31、HFG1、IC289、Lo13、M97、El1、Ba1、Ou2、Jn1、Hb5、Dr3、Fg1。Dr3=GPT Ju1担当、Fg1=GPT C担当、Museは新規5。残りは担当解放時に順次差分のみ再判定。最新割当はSTATUS。実用上の最良比較済み候補を必ず記録し、厳格な追加確認と分ける。無期限の再精査・全原画確認は目的ではない。
高速新規pilot 9/10確定、混合10 v2で追加4確定（途中報告、残6）。20新規2チーム、Muse5別枠。候補生成は4692完了、実検索と混同しない。

23:11：Dr3 HASH31969厳格検索語採用確定 baefd09、残13。最新担当 A El1/B Ba1/Pa6 Jn1/Ju1 Hb5/C Fg1、Muse新規10（9490fb4＋前5追補）。高速新規40件27確定/13保留。詳細は最新STATUS。

23:15：Fg1/Hb5/Ba1確定追加、54/64。El1 15語広3が実用最良（厳格未加算）。残10はEl1/Ou2/Jn1/PuWe1/Abell31/Abell21/HFG1/IC289/Lo13/M97。A Ou2、B Abell31、C Lo13、Pa6 Jn1、Ju1 PuWe1、Muse新規20（8ff796f）進行中。高速新規55件中42確定（Muse15、GPT27）、13HOLD。Muse抜取2/2一致。

23:17：Lo13/Jn1の検索語選択確定、56/64残8（El1,Ou2,PuWe1,Abell31,Abell21,HFG1,IC289,M97）。A Ou2、B Abell31、C HFG1、Pa6 IC289、Ju1 PuWe1、Muse次20。El1実用候補15語、厳格未加算。必ず最新STATUSとFAST_PATH 87b10b6の正規固有語由来の注釈／裸曖昧語比較法を参照。

23:26：追加HFG1/El1/M97/Ou2/Abell31確定、63/64、残Abell21のみ（C担当）。A Muse訂正20の4件抜取、B/Pa6/Ju1は新規30割当 caf26c4 各10、Muse20訂正 761d509 の入力一致確認・実URL再照合待ちで未加算。高速55件42確定/13保留（先行Muse15は抜取2/2一致済）。使用後の自己タブ閉鎖指示、FAST_PATH c04b6dc、validate-fast-batch.py 58c33d0。最新STATUS参照。


## 23:43 JST 最新再開点
- 優先64完成： [最終台帳](priority64-final-decisions-20261225.md) cf3d310（旧42+新22、全画像実写判定は別）。
- [全体進捗台帳](catalog-progress-ledger-20261225.jsonl) e001c7e：312一意HASH、265確定（優先64、新規182、旧再認定19）、47HOLD。入力生成＝実検索完了ではない。
- [FAST_PATH](FAST_PATH.md) e89edf7：v2表記揺れ、v3非数値656隔離、RP原典照合、機械的入力HASH集合一致、固定Museテンプレート、作業済み自己タブ閉鎖、Muse連絡は冒頭【dots／ほうじ茶からの指示】を必ず付ける。最新STATUSを優先。
- RP651原典/座標検証新規509件を順に検索中、既検索4、その他138確認待ち。現在A RP20d、B RP20e、Ju1 RP40b先頭20、C/Pa6 RP40c 各20、MuseRP30固定テンプレート。進行中は重複割当禁止。先行RP20+A10+B10は全件明示0・確定。原典の固有RP/RPJ名称を維持。
- Muse固定20b完了19/1HOLD、誤転記対策済み、過去の却下監査を計数しない。承認前通知・終了報告をこのDot TL、指示はMuseアプリ直接。許可は指定監査保存のみ、実カード/結果を確認。

## 2026-12-26 00:19再開点（最新）
- [STATUS](STATUS.md) 561ab93、[全台帳](catalog-progress-ledger-20261225.jsonl) 2337747：565確定、65HOLD、630一意HASH。RP58j 44確定14HOLD、RP review20b19確定1HOLD。全dots担当が作業終了し監査保存済。Muse固定RP30 row11–30担当（先頭10済）。
- Muse障害はChrome更新再起動後、GitHub読取とDot TL受信の両方で復旧確認。ユーザーが再発時に同じ手順を許可： [MUSE_WORKFLOW](MUSE_WORKFLOW.md) 71022c2。個人タブ記録・復元、旧タスク停止、読取テスト、連絡テスト。権限拡大や認証反復なし。
- RP58jの未取得14は回復後小バッチで再試行、未検証のreview aliasは rp-pending-live-queue-20261225-2344.jsonl の最新台帳/担当差引。並列は少数から徐々に増やす。公開変更なし、他作業保留。

## 2026-12-26 01:02 JST再開スナップショット（上段の旧件数より優先、必ず最新STATUS参照）
- 台帳 `catalog-progress-ledger-20261225.jsonl` 1eb19bf：833一意、749確定、84HOLD。優先64完了（検索語選択）・公開設定未変更、他作業保留。
- B：層別120 block7 row61–70稼働。C：Muse10b 前5未取得と後半2非ゼロ4詳細だけ引継ぎ中。Pa6停止。Muse10b後半5の部分監査読戻し、3明示0のみ認定、前5未取得、再検索しない観測済み分を保持。新規Muse balanced block4（ef3fb79）は未割当予約、冷却・負荷を見て最大5件で再開。
- 10/20件比較：同担当20件10確定/10HOLD、4欠測、320秒；同担当10件7確定/3HOLD、0欠測、204秒。対象難度/並列軽減の交絡あり。暫定GPT2担当×10件で確認、Muse小規模再開は実状を確認してから。公式制限の迂回なし。
- 次未割当：層別120 block8–12（未実測）。block4はMuse予約。既存HOLDは台帳と元監査を確認して必要な未取得・差分のみ検索。既存未開始の正規名数値候補は別途追加生成可能。

## 2026-12-26 01:52 JST再開スナップショット（最新STATUS優先）
- 台帳 `catalog-progress-ledger-20261225.jsonl` c30aaca：1,069一意、963確定、106HOLD。優先64検索語比較選択完了・公開設定未変更。ユーザーは全検証後まとめて反映と確認、実反映は別途指示までしない。
- 3担当を柔軟に運用：B priority200 block20 row191–200、Pa6 priority300 block1前半 row1–5、C同後半 row6–10。固定300 26c5a87（250低・50中）を旧200/その他割当/台帳と重複なしで準備。未実測。次はpriority300 block2など未割当を配分。現在3担当は欠測0の実績、追加するときは小5から、実確定/分と欠測の両方で判断。公式制限/上限/冷却は尊重。
- Museは2件診断報告明示0だがactualURL/queryExact/TD/時間欠落で未認定（457652d）。旧原典RP10/1047別名N52衝突はMuse回答のみ根拠不足。最新ユーザー希望でMuse固定3 8839dc8 HASH3207,2975,3133 実検索を01:49送信済。画面の観測時に必要字段を実記録、Muse TLへ直接表を返しdotsがGitHub監査保存。Muse承認待ちを省くため役割分担し、無効操作の反復・再検索・推測を避ける。残3だけ担当、他の先行5+2未確定は別途引継ぎ。
- 200残り：B block20作業中、C/Pa6 block19各済。Muse block4a row31–35未確定、block4b row36–37条件不足・row38–40Muse稼働。旧balanced12未割当・後半2/4未試行とMuse以前5は別途。直近全体一巡見込み13.5h（01:44時点42分実測、未着手数基準・難件/HOLD別）。ユーザーに毎バッチ集約報告。


## 2026-12-26 06:02 JST 再開スナップショット（最新STATUS優先）
- 正本4,692一意、[現台帳](catalog-progress-ledger-20261225.jsonl) 2,831着手・2,603確定・228保留・1,861未着手。優先64/64検索語選択済、他タスクと公開設定変更は停止。検索語確定と最終公開前QAは別。
- [全正本照合0549](catalog-coverage-resume-4692-20261226-0549.json) a8437ff：未登録1,861＝通常固定1,635、旧監査再利用80、同定待ち137（RP130、数値7）、分類QA4、Muse予約5。全原典42件照合一巡で31 source-ready、すべて未実測。次低負荷固定 [26件](fast-path-low-load26-resume-20261226-0533.json) d32f47e（block1 5128,5302,32713,4398,803、block2 4147,4162,4247,4248,4634）。
- 04:45〜48の全並列欠測、その後04:54と05:33の単独回復試験も件数欠測で失敗。全AstroBin実検索停止。少なくとも06:35 JSTまでは一切検索/再試行なし。07:00以降、公式制限がない場合のみ1担当新規小1〜3の観測試験、連続2欠測または開始障害・明示制限即停止、安定後だけ段階増員。異経路で制限を迂回しない。
- 公開前QA： [0531増分](astrobin-stage-increment-20261226-0531.json) 1101597、[裸語7解消追補](astrobin-stage-qa-bare-policy7-resolution-20261226-0533.json) 3ab413e、残109。旧QA差分60/325語は既存記録で未解消、再検証キューを保持。公開PNmap未変更。[STATUS](STATUS.md) の最新担当と監査を確認。
- Muse：02:02以降の固定5 6216ac2は未配信で予約継続。06:01にサイドチャット表示は復旧、新しい非検索指示（1320/4323原典照合、旧固定5実検索停止）1回送信中、受領未確認。返信確認前に再送や重複割当しない。利用上限、明示制限を尊重。結果監査保存はdots担当。公開変更なし。

## 2026-12-26 08:38 JST — 全実検索停止（最優先）
08:36の単独回復試験 [監査964e7d0](fast-path-low-load-recovery-small3-20261226-0836.json) でCloudflareの明示的なアクセスブロック（Attention Required / you were blocked）を確認。32713・4398欠測、803未着手。AstroBin [利用規約](https://welcome.astrobin.com/terms-of-service) USER CONDUCT 10では書面の明示許可がない自動利用を禁止し、アクセス制限の迂回も禁止。GPT/dots/Muse全担当はAstroBinの新規アクセス・自動検索・回復試験を停止する。旧割当（Muse予約5を含む）はすべて停止。10:00予定は撤回。運営者の書面許可と正規の解除/許可された方法確認なしに再開しない。別IP・別ブラウザ・API等による迂回なし。公式[API案内](https://welcome.astrobin.com/application-programming-interface)も利用許可の範囲を確認してから。既存監査と候補は原状保存、公開PNmap変更なし。台帳2835着手・2603確定・232保留・1857未着手。公開前QA85。ユーザー承認後のみ運営者へ問い合わせる。
