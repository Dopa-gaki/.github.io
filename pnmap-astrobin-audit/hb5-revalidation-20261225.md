# Hb 5 再検証監査（2026年12月25日，Muse担当）

対象：Hb 5（PN G359.3-00.9／PK359-00.1，HASH ID 1309）．他天体は対象外．公開PNmap設定は変更しない（監査蓄積のみ）．

## 背景と照合課題

- dots側：84mruq，yw7rbo，z0sa5n，u6q09a の4作品原版でPK359-00.1注釈位置の双極像を確認．旧確実3件と合わせ少なくとも7件．
- Muse側旧判定：いずれの文字列でも対象0件，保留継続．
- 照合結果：旧判定は検索表記の取りこぼしであった．現行公開検索語（PNG/PN G表記，He/Hen 2-286，ESO 455-42，Wray 16-310，IRAS 17447-2958，PK 359-0.1／PK359-0.1，ARO 389等）は，今回の実検索でも各語0件であった．AstroBinの注釈・説明で実際に使われる表記は空白なしの「PK359-00.1」であり，これが旧検索に含まれていなかった．

## 検索方式と全確認範囲

AstroBinネイティブ検索のバックエンド（image-search API，textパラメータ）に単一語・引用符付き語を投入し，件数と結果全件（146件は3ページ全件，その他は全件）のタイトル・説明テキストを確認した．既知天体Abell 7の引用符検索46件が既存記録と一致し，検索経路の妥当性を確認した．複数語の同時投入はANDとして働くこと（"Abell 7" "Abell 33"=0件）を確認し，OR(ANY)は単一語結果の和集合として評価した．

## 候補比較（ANY単一語）

| 検索文字列 | 件数 | 対象（Hb 5が写る／言及） | 混入 | 備考 |
|---|---:|---:|---:|---|
| "Hb 5" | 9 | 1（nbytav） | 8 | 混入はHβ 5nmフィルター等．nbytavは説明に「Pk359-00.1 otherwise known as Hb 5」 |
| Hb5 | 2 | 1（75bahr） | 1 | 75bahrは「Hubble's double bubble (or PK359-00.1)」と説明．混入はFrosty Leo説明中の言及のみ |
| Hb 5（引用符なし） | 508 | 未全確認 | 大量 | Hβ全般に一致し不採用 |
| "Hubble 5" | 2 | 0 | 2 | 人工星・GK Per説明中の言及のみ |
| Hubble 5（引用符なし） | 2,789 | 未全確認 | 大量 | Hubble望遠鏡・パレットに一致し不採用 |
| "PK359-00.1" | 146 | 146（視野内注釈） | 専用撮影としては146 | 全件が銀河中心方向の広角作品で，注釈対象としてPK359-00.1を含む．既知4件は3・4・7・9位 |
| "PK 359-00.1" | 1 | 1（5nj16w） | 0 | 説明に「planetary nebula PK 359-00.1 can be seen as a red figure-eight」 |
| PK359-00.1（引用符なし） | 309 | 未全確認 | 多数 | 部分一致で拡大し不採用 |
| PK359／"PK359" | 671 | 未全確認 | 大量 | 不採用 |
| "G359.3-00.9"／"PN G359.3-00.9"／"PNG 359.3-00.9" | 各0 | 0 | 0 |  |
| "PK 359-0.1"／"PK359-0.1"（現行語） | 各0 | 0 | 0 | ゼロ埋めなし表記は使われていない |
| "He 2-286"／"Hen 2-286"／"Henize 2-286"／"ESO 455-42"／"Wray 16-310"／"ARO 389"／"IRAS 17447-2958" | 各0 | 0 | 0 | 別名はAstroBin上で使われていない |

## AND(ALL)比較

- "PK359-00.1" AND "Hb 5"：1件（nbytavのみ）．
- "PK359-00.1" AND Hb5：1件（75bahrのみ）．
- "Hubble 5" AND "PK359-00.1"：0件．
- ANDは既知7件のうち1件しか残らず，取りこぼしが大きいため不採用．

## 既知7件の再現率

既知7件＝dots原版確認4件（84mruq，yw7rbo，z0sa5n，u6q09a）＋説明でHb 5／PK359-00.1に言及する3件（nbytav，75bahr，5nj16w．旧確実3件とみられる）．

- "PK359-00.1"単独：6/7（5nj16wを漏らす）．既知4件は全て上位9件内．
- OR「"PK359-00.1" "PK 359-00.1"」（ANY和集合）：147件，7/7．追加は5nj16wの1件のみで混入増なし．
- "Hb 5"／Hb5をORに加えると，対象増なしに混入が9件増えるため加えない．

## 判定

採用候補（監査蓄積，公開反映はしない）：ANYで「"PK359-00.1" "PK 359-00.1"」．

理由：Hb 5専用撮影の作品はAstroBin検索で確認できず，実写は銀河中心方向の広角作品の視野内に注釈対象として写る形でのみ存在する．旧検索語は全て0件で再現率0であったのに対し，本候補は既知7件を全て拾い，うち説明で対象に言及する3件と原版確認4件が上位に来る．ただし146件は広角注釈型であり，専用撮影の適合率としては低い．この点は厳格完了と区別し，「注釈視野型・低専用適合率の採用候補」として記録する．ANDは取りこぼし過大で不採用．

## 代表作品

- ID nbytav「SH2-18 HaRGB」Andrea Tasselli（andreatax）https://app.astrobin.com/i/nbytav
- ID 75bahr「Tom Thumb open cluster (NGC 6451)」Claudio Tenreiro（si-cho）https://app.astrobin.com/i/75bahr
- ID 5nj16w「At The Rift's Edge」George Hoffman（george_hoffman_astrophoto）https://app.astrobin.com/i/5nj16w
- ID 84mruq「Gum 70, sh2-16, RCW 137 HOO」Navy972 https://app.astrobin.com/i/84mruq
- ID yw7rbo「Sh2-15」Gilmour Dickson（gilghana）https://app.astrobin.com/i/yw7rbo
- ID z0sa5n「Sh2-15 - Sh2-21」Nick Large（Nicolarge）https://app.astrobin.com/i/z0sa5n
- ID u6q09a「Sh 2-15 to Sh 2-20 Complex」Gilmour Dickson（gilghana）https://app.astrobin.com/i/u6q09a

## 次回・停止理由

- Hb 5は本監査で判定完了（採用候補，注釈視野型）．公開反映はdots／uedaさんの指示待ち．
- 次回対象：dotsの割当指示待ち（他天体には着手しない）．
- 停止理由：担当Hb 5の作業完了のため．
