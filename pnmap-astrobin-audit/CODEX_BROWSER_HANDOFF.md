# Codex：AstroBin検索設定のブラウザ検証

## 目的と分担
ChatGPTが別名・通称・表記違い・検索文字列候補を調査し astrobin_search.json に蓄積する。Codexはその候補をAstroBinの通常の検索画面で検証する。候補台帳は読み取り専用とし、検証結果は astrobin_browser_results.json に保存する。未調査天体の別名探索は原則ChatGPT側に任せるが、ブラウザ検証で発見した候補は結果内に記録してよい。

## 作業場所
- Dopa-gaki/.github.io
- branch: astrobin-search-audit
- directory: pnmap-astrobin-audit/
- 入力: astrobin_search.json（最新版）、priority_review_queue.json（補助、古い場合は入力台帳を優先）
- 出力: astrobin_browser_results.json
- 公開main、PNmap本体、画像データ、候補台帳には手を加えない。
- 明示的なユーザー承認があるまで、最終統合の準備・実行を開始しない。「続けて」は調査継続のみ。

## 検証手順
1. 最新の両台帳を取得する。まずHASH T/Lかつ長径300秒角以上の88件を優先し、既に同一候補で検証済みの天体を飛ばす。
2. Codexで利用可能なBrowser/Chromeを開き、https://app.astrobin.com/search の通常UIで検索を試す。利用条件を遵守し、無許可自動スクレイピング、隠れたAPIの直接呼び出し、アクセス制限回避は行わない。利用できなければブロッカーとして記録する。
3. 代表的な単一名称のALL検索、別名のALL検索、複数の名称を組み合わせるANY検索を比較する。UIに存在するモードのみ使用し、実際に適用されているフィルタを確認する。必要時に追加・削除した語の限界寄与を調べる。引用符の扱いも実際のUIで確認する。
4. 検索結果数、確認した投稿ID、目的天体が写る画像、無関係画像、画角外・注釈のみ、同一撮影の重複、不明画像を分ける。画像と必要に応じて座標・説明を照合する。検索結果の総数を有効数としない。広視野で目的天体が視認できる画像は有効とする。
5. 目的天体の重複のない画像が多く、無関係な画像が少ない設定を1つ選ぶ。ANYが有利とは限らない。大量結果は確認範囲・ページ・抽出法を記録し、標本評価と全件評価を区別する。比較不能なら確定しない。0件は実際のUIが0件を表示した場合のみ記録する。
6. 天体ID単位で結果を保存する。入力候補のquery/matchTypeと取得時のblob SHAを記録し、変更があれば再検証対象とする。保存直前に結果ファイルを取得し、SHA付き差分更新。競合時は再取得し統合し、他者の結果を消さない。
7. 毎回実施件数、確定件数、標本評価件数、未確認件数、ブロッカーを報告。候補生成だけを検証済みとしない。

## 出力の推奨構造
records[PNmap ID] = { id, name, inputLedgerSha, inputCandidate, checkedAt, tests: [{query, matchType, searchUrl, nativeCount, checkedPostIds, relevantIds, irrelevantIds, duplicateIds, uncertainIds, coverage, notes}], selected: {query, matchType, searchUrl, rationale} または null, status, notes }
status は VERIFIED（根拠十分な比較）、SAMPLED（標本のみ・暫定選択）、BLOCKED（アクセス不能）、PENDING（未着手）を区別。VERIFIEDでも試した範囲を超える絶対的最適性は主張しない。候補と結果を統合するのは承認後の別作業。

## 初回
少数（Abell 39、HFG 1、NGC 6302など）でブラウザ利用と検索方式、結果の保存が実際に機能することを確認してから対象を拡大する。ブラウザを使用できない場合は、成功したと報告せず停止する。

## 追加の候補供給
catalogue_seed_T.json / catalogue_seed_L.json / catalogue_seed_P.json に全4692天体の未検証候補を準備済み。astrobin_search.json の調査済み候補を優先し、未登録天体はseedを補助として利用可。holdは曖昧な名称・衝突候補であり、無条件にANYへ追加しない。最初は有力な単一名と少数の別名を試し、必要に応じてANYを拡張する。seedは検索済み・確認済みの証拠ではない。ブラウザ検証の根拠が得られた場合にのみ結果を保存する。公開main変更・最終統合は承認まで禁止。
