# 旧完了42のOR/AND補完監査（完了・2026-12-25）

対象：旧42のうち明示ALL記録がなかった33件（旧残22とは別）。旧42/22の原始リストは [復元ロスター](priority64-roster-2026-12-25.md)。開始はSTATUSの21:34 JST記録。先に[27件の論理比較](dot-legacy-and-supplement-20261225-partial.md)を保存した。残6件はAstroBinネイティブ検索フォームで検索語を入力し、ALL表示を実確認、全結果カードIDを取得した。旧監査にある同一カードの分類と照合した。新規6件の全カードは63件、全63件の分類を照合。annotation_only_possible は真に含めない。

## 結論

- 旧42の内訳：旧明示ALL9＋新明示ALL6＝15、追加ALLの必要なしと既存証拠から判定27。実検索ALLを42件行ったと誤計上しない。
- 6件中，Lo 5のみ検索モードALLの候補採用を推奨。残り5件は既存OR維持。公開設定未変更。
- 27件は既存精密ORで観測済み真の和集合を保持し混入ゼロ，または真の作品なし。比較した同じ候補語集合ではANDが精度を実質改善できない。Pa161の別試験未精査74件は中間報告に明記。任意の追加語・将来投稿の不在を証明するものではない。

| 天体 | PNG/HASH | 旧OR (真/注釈/別/計) | 新ALL (真/注釈/別/計) | 観測済み真の保持率 | 判定 |
|---|---|---:|---:|---:|---|
| Ou 1 | 151.0-00.4/8458 | 20/0/2/22 | 9/0/0/9 | 9/20 | OR維持 |
| Lo 5 | 286.5+11.7/887 | 1/0/1/2 | 1/0/0/1 | 1/1 | ALL候補 |
| Lo 8 | 310.3+24.7/958 | 6/0/1/7 | 4/0/1/5 | 4/6 | OR維持 |
| Kn 26 | 084.6-07.9/4366 | 56/11/0/67 | 30/7/0/37 | 30/56 | OR維持 |
| Hf 69 | 294.9-00.6/914 | 28/1/0/29 | 1/0/0/1 | 1/28 | OR維持 |
| Mz 3 | 331.7-01.0/1052 | 32/1/3/36 | 8/0/2/10 | 8/32 | OR維持 |

## 6件の検索記録（画面で確認したURL）

### Ou 1
- 検索語（個別チップ）：Ou 1; NGC 1491。モード：ALL。
- [実検索URL](https://app.astrobin.com/search?p=eJy7ua4ktaLEVtXcSdXIqCwxpzQVSKsaO4JIU2cg6V%2BqamRgCGEDWRCGn7szSNTEEi4BRCBGbmJJckZIZQHCFEcfH7hsfl5OZXBqYlFyhmdeSGZJTmqxY16KS2pxclFmQUlmfl4xRFdaYk5xqqq5i1pBYnqqrSGYCs6sAjINDAB5tzJF)。[旧OR監査](dot-revalidation-decisions-20261225-r15.jsonl)。
- 全件カード分類（AstroBin post ID）：
  - 真：r4gao2 r73f2c l6904f 0q2pyr yuh0sp tpcgup vnvoys k1c6cf 3beu3e
  - 注釈のみ候補：なし
  - 非対象：なし
- 判定：OR維持：20真を全保持する精密ORに対しALLは11真を失う。127件の広域OR旧監査と照合し，9件すべて真を確認。

### Lo 5
- 検索語（個別チップ）：Longmore 5; PK 286+11.1。モード：ALL。
- [実検索URL](https://app.astrobin.com/search?p=eJy7ubMktaLEVtXcSdXIqCwxpzQVSKsaO4JIU2cg6ZOfl56bXwQUNjCFiABZEEaAN5BpZGGmauRkaKhnCJMFIhAjN7EkOSOksgBhoKOPD1w2Py%2BnMjg1sSg5wzMvJLMkJ7XYMS%2FFJbU4uSizoCQzP68YoistMac4VdXcRa0gMT3V1hBMBWdWAZkGBgDyezXB)。[旧OR監査](revalidated-Lo5-20261225.json)。
- 全件カード分類（AstroBin post ID）：
  - 真：nb0648
  - 注釈のみ候補：なし
  - 非対象：なし
- 判定：ALL候補採用推奨：既知真1件を完全保持し，旧ORの非対象ur6ww9を除外。旧PK広義20は1真・19注釈のみで真の追加なし。公開変更はしない。

### Lo 8
- 検索語（個別チップ）：Longmore 8; planetary nebula。モード：ALL。
- [実検索URL](https://app.astrobin.com/search?p=eJxFjEEOgjAQRU9T14gxuGGBsjHpDi4w1hGalGnTDkQ8mxfxNg4SNZn8%2F%2FJn%2FryejHcuVXFUeT6BG1Fc7apF9ydR7akbfJQ4O6yJ0ArBASFDnCUhvIwOvgcyCwzApm%2Fn8P9Zaf3benJzgxBNf6bWssNU0bXGZKINbD2ltXUDl1AV9SZAh%2BX2Y419CGbZG%2B3MOXk%3D)。[旧OR監査](revalidated-Lo8-20261225.json)。
- 全件カード分類（AstroBin post ID）：
  - 真：uwvkou irgzqy dz1uvw 1w5hd1
  - 注釈のみ候補：なし
  - 非対象：ur6ww9
- 判定：OR維持：ALLはt2xysh・fyqg2vを失い，非対象も残る。

### Kn 26
- 検索語（個別チップ）：Kn 26; planetary nebula。モード：ALL。
- [実検索URL](https://app.astrobin.com/search?p=eJxFjDEOwjAMRU8T5hAEnToEuiC6tRcwwdBIwY0SFxEuxlm4DSkRIFn%2FP9vffj0Z71yLaiuUuoGbMLtY6VnXu6wHEkqqTWkyFvAOCBlCyhPC4%2BTgG8g1wxXYDH3y%2F3e6bX%2FbkVzqEIIZ9tRbdhg1nRqMJljPdqRYrs7gIoqqWXi4YL38WGcfGaV8A07%2BNxo%3D)。[旧OR監査](revalidated-Kn26-20261225.json)。
- 全件カード分類（AstroBin post ID）：
  - 真：k74f7h w293l1 cmdgk7 2bxbhh qhetwy 9up06b ycsvzn stxcwt hnkrlb ijnszg 4eyrsq t4uoif b4vom5 lvul3d p5ojp6 i14f1o nw4pwv pxeeak g6h5up shzto2 2p522f tp7461 txqikx v9zb8h qn0e7g lvc87v om3m7k o26f8k 8ffokl tb6gws
  - 注釈のみ候補：be04gh a6x9x5 ervel7 q5n34m m1s5i9 64igwj azziwh
  - 非対象：なし
- 判定：OR維持：ALLで26真を失い，注釈のみ候補も7件残る。

### Hf 69
- 検索語（個別チップ）：He 2-72; planetary nebula。モード：ALL。
- [実検索URL](https://app.astrobin.com/search?p=eJy7ubMktaLEVtXcSdXIqCwxpzQVSKsaO4JIU2cg6QEUMDDSNYdygRwIoyAnMS%2B1JLGoEiiSl5pUmpMIUwBEIEZuYklyRkhlAcJARx8fuGx%2BXk5lcGpiUXKGZ15IZklOarFjXopLanFyUWZBSWZ%2BXjFEV1piTnGqqrmLWkFieqqtIZgKzqwCMg0MAJbIN3A%3D)。[旧OR監査](revalidated-Hf69-20261225.json)。
- 全件カード分類（AstroBin post ID）：
  - 真：185321
  - 注釈のみ候補：なし
  - 非対象：なし
- 判定：OR維持：ALLで27真を失う。

### Mz 3
- 検索語（個別チップ）：Ant Nebula; planetary nebula。モード：ALL。
- [実検索URL](https://app.astrobin.com/search?p=eJy7uacktaLEVtXcSdXIqCwxpzQVSKsaO4JIU2cg6ZhXompk4JeaVJqTCBEBciGMgpzEvNSSxKJKoEgeigIgAjFyE0uSM0IqCxBmOvr4wGXz83Iqg1MTi5IzPPNCMktyUosd81JcUouTizILSjLz84ohutISc4pTVc1d1AoS01NtDcFUcGYVkGlgAADoizl4)。[旧OR監査](revalidated-Mz3-20261225.json)。
- 全件カード分類（AstroBin post ID）：
  - 真：qpi0ge roymhn jm6bks rmesse 2g9qj0 257417 guhljy 186875
  - 注釈のみ候補：なし
  - 非対象：ybu9xp ebjror
- 判定：OR維持：ALLで24真を失い，非対象も2件残る。

## 引継ぎ

旧42のOR/AND補完は終了。Lo 5の推奨設定を関係担当が今後の採用候補台帳へ反映すること（公開ボタン設定は変更しない）。旧残22の並列担当は別進行であり，このファイルの完了件数と重複加算しない。
