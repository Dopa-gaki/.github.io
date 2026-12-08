# 2026-12-08 — 一回限りの再取得例外

ユーザー指示により全PN初回探索終了前に待機21候補を再点検。原ページ・ライセンス・代替版を照合。各候補の深度は異なる（個別画像URLが分からない候補は出典・検索経路再確認まで）。

| HASH | 天体 | 結果 |
|---:|---|---|
| 390 | Abell 56 | AstrobasicsでJerryyyyy CC BY-NC-SA 4.0、原Telescopius 94452は取得不可 |
| 693 | IC 351 | Astrobasics個別許諾再確認、Telescopius 22277取得不可 |
| 604 | IC 5217 | Astrobasics個別許諾再確認、作者名検索も直接画像未発見 |
| 781 | M 1-14 | Commons原PNG 467×465を目視成功、淡い外殻と青白い楕円構造。Flickr原作品・CC BY 2.0確認、無加工の直接URLを登録 |
| 3064 | PHR J1724-3859 | arXiv原PNG取得不可、第三者権利条件未確認 |
| 709 | K 2-1 | Astrobasics個別記録とSIMBAD PN分類を確認、反射星雲分類との差・原画像未解決 |
| 8458 | Ou 1 | 撮影者ポートフォリオの個別記録とCC BY-NC-SA 4.0を再確認、直接画像URL未発見 |
| 723 | H 3-75 | 撮影者ページでHASH723確認、AstroBin原寸リンク取得不可、適切なトリミング未達 |
| 1051 | Hen 2-161 | Flickr原作品、通常JPEG・_b・_z取得不可、Commons個別版未発見 |
| 653 | K 3-90 | IAC公式出典明記条件・検索フォームとSIAレジストリ確認、個別原画像未取得 |
| 673 | K 3-94 | 同IAC公式取得経路確認、個別原画像未取得 |
| 323 | K 4-8 | Astrobasics個別CC BY 2.0再確認、作者原画像未発見 |
| 991 | Hen 2-138 | Commons原PNG再度白一色、Flickr原PNG取得不可 |
| 473 | Hen 1-1 | Flickr原ページ、Commonsカテゴリ取得不可、検索で個別版未発見 |
| 569 | Abell 71 | 撮影者CC BY-SA 4.0再確認、原寸リンクsh2-155.jpg取得不可、AstroBin本文のみ |
| 883 | Hen 2-41 | Flickr原作品、通常JPEG・_b・_z取得不可 |
| 180 | H 2-18 | 大学PDF Fig1目視、CC BY 4.0確認、出版社HTML/F1/候補JPEG取得不可、独立抽出未達 |
| 1239 | H 1-43 | DOI取得不可、個別パネル未取得 |
| 4432 | IPHASX J221118.0+552841 | Frontiers原WebPを目視、右Bのみ必要、コンテナcurl DNS解決失敗、切り出し不可 |
| 420 | K 3-36 | IAC公式取得経路確認、PNebulae転載記録、公式原画像未取得 |
| 439 | K 3-24 | IAC公式取得経路確認、個別原画像未取得 |

採用1：HASH 781 M 1-14、現行HASH major 5.7″、名称一致。https://commons.wikimedia.org/wiki/File:HST_PN_M_1-14.png （Solomon Hendrix、Flickr review CC BY 2.0）、https://upload.wikimedia.org/wikipedia/commons/f/f0/HST_PN_M_1-14.png をWebで原寸目視、467×465px、非空白、青白い中心構造と淡い外殻。多波長カラーの確認はできていないため blue-tinted と limited を明記。画像バイトのローカル保存は未実施、既存release方式で直接URLを登録。旧数値プロファイルに781なし、既存サーベイを残す。独立した旧サーベイ実画像との目視比較・公開ブラウザ実表示は未実施。アプリblob 81a6bc8feae4a5c372b48e454678fe81c34792ce、index blob c6f48667fb03806d788939f650a17ea878f1f20f、main再取得一致。

他の出典：Astrobasics https://astrobasics.de/en/gallery/catalogs/abell/ https://astrobasics.de/en/gallery/catalogs/ic-2/ https://astrobasics.de/galerie/kataloge/sonstige/ https://astrobasics.de/galerie/portfolio/sonstige/ 、IAC https://research.iac.es/proyecto/nebu/cgi-bin/nebulo.pl 、H2-18 https://research-management.mq.edu.au/ws/portalfiles/portal/417037771/414748396.pdf PDF p2目視、Frontiers https://www.frontiersin.org/files/Articles/897904/xml-images/fspas-09-897904-g001.webp 目視。コンテナDNS障害により画像切り出し未達。

再取得待機21→20、代表169→170（従来台帳値に新規1加算）。初回探索数163・残503不変。次回は通常の未処理初回検索に戻り、残20は全PN終了後に再取得。今回の例外は終了。
