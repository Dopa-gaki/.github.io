# 旧完了42のOR/AND補完監査（中間・2026-12-25 21:35 JST）

対象は旧42中で明示ALL実検索記録未発見の33件に限定。旧残22の別担当と重複しない（[STATUS](STATUS.md) 21:34開始）。既存全確認ORの真の和集合を保持し混入ゼロ、または精査済み候補で真の作品0のケースについては、AND＝同じ語集合に対する部分集合であり再現性を増やせず、現在の精度を改善できないため、再検索しない。**実検索AND実施数に加算しない**。対象保持・混入の現実的な追加改善の可能性がある6件だけ別にALLを実検索予定。「全確認」は記録済み比較の範囲であり将来の投稿や任意の検索語による不在を保証しない。

## 27件：論理比較で追加AND不要（既存監査に戻って検証した）

| 天体 | PNG/HASH | 既存OR成果・範囲 | 監査根拠 |
|---|---|---|---|
| Ou 7 | 068.3+02.6/31779 | 2/2真、広義42/42（真2・別40） | [dot-revalidation-decisions-20261225-r08.jsonl](dot-revalidation-decisions-20261225-r08.jsonl) |
| Dr 1 | 260.9-08.5/31967 | 0/0、広義90/90・真0 | [dot-revalidation-decisions-20261225-r07.jsonl](dot-revalidation-decisions-20261225-r07.jsonl) |
| Dr 2 | 248.0-05.3/31968 | 0/0、広義130/130・真0 | [dot-revalidation-decisions-20261225-r13.jsonl](dot-revalidation-decisions-20261225-r13.jsonl) |
| Ch 1 | 070.8+03.0a/31737 | 5/5真、広義41/41（真5、別36） | [dot-revalidation-decisions-20261225-r06.jsonl](dot-revalidation-decisions-20261225-r06.jsonl) |
| Lo 12 | 340.8+10.8/1085 | 0/0、広義51/51（注釈候補51、原画像個別追加確認も真0） | [revalidated-Lo12-20261225.json](revalidated-Lo12-20261225.json) |
| Ou 3 | 059.2+01.0/10957 | 10/10真、広義133/133（真10・別118・注釈5） | [revalidated-Ou3-20261225.json](revalidated-Ou3-20261225.json) |
| Lo 11 | 340.8+12.3/1086 | 1/1真、広義56/56（真1・別1・注釈54、未検出） | [revalidated-Lo11-20261225.json](revalidated-Lo11-20261225.json) |
| IC 972 | 326.7+42.2/1019 | 7/7真、広義420/420（真7・別411・注釈2） | [revalidated-IC972-20261225.json](revalidated-IC972-20261225.json) |
| Sp 3 | 342.5-14.3/1100 | 0/0、広義127/127（別115、注釈12は信号未確認） | [revalidated-Sp3-20261225.json](revalidated-Sp3-20261225.json) |
| Ra 17 | 059.1-01.4/8215 | 1/1真、広義35/35（真1・別34） | [dot-revalidation-decisions-20261225-r05.jsonl](dot-revalidation-decisions-20261225-r05.jsonl) |
| Su 10 | 261.3-13.4/33766 | 0/0、広義135/135真0 | [dot-revalidation-decisions-20261225-r09.jsonl](dot-revalidation-decisions-20261225-r09.jsonl) |
| Lo 17 | 356.8-11.7/1229 | 1/1真、広義71/71（注釈候補70、個別追加確認も真1） | [revalidated-Lo17-20261225.json](revalidated-Lo17-20261225.json) |
| Dr 31 | 052.6-02.0/32234 | 0/0、広義3/3別天体 | [dot-revalidation-decisions-20261225-r02.jsonl](dot-revalidation-decisions-20261225-r02.jsonl) |
| Pa 161 | 026.1-17.6/23436 | 6/6真、別名・負語テストあり、負語テストのみ残74未精査 | [dot-revalidation-decisions-20261225-r02.jsonl](dot-revalidation-decisions-20261225-r02.jsonl) |
| Kn 50 | 119.1+12.4/4371 | 9/9真、追加を含め全判定 | [dot-revalidation-decisions-20261225-r02.jsonl](dot-revalidation-decisions-20261225-r02.jsonl) |
| Pa 28 | 076.8-08.1/15566 | 6/6真、広義10/10（真6・別4） | [dot-revalidation-decisions-20261225-r03.jsonl](dot-revalidation-decisions-20261225-r03.jsonl) |
| Kn 9 | 059.1-00.7/490 | 24/24真・全件確認 | [revalidated-Kn9-20261225.json](revalidated-Kn9-20261225.json) |
| Cr 1 | 100.3+02.8/4386 | 5/5真、広義23/23（真5・別18） | [dot-revalidation-decisions-20261225-r05.jsonl](dot-revalidation-decisions-20261225-r05.jsonl) |
| Kn 17 | 065.7+04.8/10880 | 2/2真、元と拡張同一 | [dot-revalidation-decisions-20261225-r01.jsonl](dot-revalidation-decisions-20261225-r01.jsonl) |
| Pa 27 | 075.0-07.2/15564 | 5/5真、広義6/6（真5・別1） | [dot-revalidation-decisions-20261225-r03.jsonl](dot-revalidation-decisions-20261225-r03.jsonl) |
| Kn 13 | 060.5-05.8/4352 | 2/2真、広義3/3（真2・別1） | [dot-revalidation-decisions-20261225-r03.jsonl](dot-revalidation-decisions-20261225-r03.jsonl) |
| Pa 152 | 108.2+08.2/23427 | 1/1真、広義4/4（真1・別3） | [dot-revalidation-decisions-20261225-r03.jsonl](dot-revalidation-decisions-20261225-r03.jsonl) |
| Kn 43 | 055.5-01.7/4380 | 1/1真、広義2/2（真1・別1） | [dot-revalidation-decisions-20261225-r02.jsonl](dot-revalidation-decisions-20261225-r02.jsonl) |
| Lo 18 | 341.2-24.6/1089 | 1/1真、広義4/4（真1・別3） | [dot-revalidation-decisions-20261225-r05.jsonl](dot-revalidation-decisions-20261225-r05.jsonl) |
| Hf 38 | 288.4+00.3/4131 | 3/3真、広義4/4（真3・別1） | [dot-revalidation-decisions-20261225-r04.jsonl](dot-revalidation-decisions-20261225-r04.jsonl) |
| Ou 5 | 086.9-03.4/15806 | 10/10真、3以前保留を作者確認 | [dot-revalidation-decisions-20261225-r04.jsonl](dot-revalidation-decisions-20261225-r04.jsonl) |
| Ga 1 | 195.7-15.0/22849 | 10/10真、作者確認を含む | [dot-revalidation-decisions-20261225-r01.jsonl](dot-revalidation-decisions-20261225-r01.jsonl) |

注：Pa161では既存の負語試験92件中74件未精査であるが、全確認した採用精密ORは既知6件を全保持、ノイズ0。負語試験の未確認数は隠さず、今回の判断は同じ採用語に対するALLだけ。Lo11/12/17・Sp3・Ou3・IC972の注釈や広視野は未検出と分類し、存在しないとは断定しない。

## 6件：ALL実検索比較予定（保留中）

- Ou 1 (151.0-00.4/8458)：Expanded 127 includes 20 confirmed (13 exact titles, 5 author details, 2 same-coordinate visually confirmed). Current21 contains19 confirmed, 2 unrelated. Full title-desc22 misses one visually confirmed post; refined22 contains all20 plus two irrelevant. Add exact observed vnvoys title phrase. No AND would improve retention of confirmed union. [旧監査](dot-revalidation-decisions-20261225-r15.jsonl)
- Lo 5 (286.5+11.7/887)：Current reduced ANY recovers target, one mention-only result; exact PNG alone found none. Broad PK yielded 19 additional field footprints, all author pages checked without target detection, no reason to add noisy PK phrase. [旧監査](revalidated-Lo5-20261225.json)
- Lo 8 (310.3+24.7/958)：All 11 unique broad result cards classified and 3 prior regional uncertainties tested with explicit angular footprint or annotated full-resolution imagery. Two field annotations kept separate from true emission; no clearly identifiable PN in the published renditions. Reduced ANY 6 true/1 unrelated, broad 6 true/3 unrelated/2 annotation-only; no additional known actual objects lost. [旧監査](revalidated-Lo8-20261225.json)
- Kn 26 (084.6-07.9/4366)：All 67 results reviewed, including 49 individual author descriptions. Broad current variant confirms many more target images (even excluding generic/tentative descriptions) without unrelated returns, supports retaining current ANY. 11 possible but not confirmed target frames counted separately. [旧監査](revalidated-Kn26-20261225.json)
- Hf 69 (294.9-00.6/914)：All cards considered; individual author pages checked for ambiguous and added results. Wider current variant gains confirmed target images, no materially unresolved differential result. [旧監査](revalidated-Hf69-20261225.json)
- Mz 3 (331.7-01.0/1052)：Current expanded includes two further clearly relevant named images and one irrelevant; the ambiguous RCW102 is shared with old query, so does not change adoption. All old cards reviewed and ambiguous author evidence rechecked. [旧監査](revalidated-Mz3-20261225.json)

27件の論理判断は今回既存証拠を再確認した新しい補完結果。残6件の実検索結果は別ファイルで追加する。公開検索設定は変更しない。
