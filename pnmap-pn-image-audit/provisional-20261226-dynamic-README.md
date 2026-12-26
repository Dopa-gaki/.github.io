# PNmap暫定184件 動的カットアウトURL登録（2026-12-26）

workflow pushが403のため、バイナリ画像を登録せず、profileの`url`にHiPS2FITS source URLを直接登録する代替方式。

- 対象184件（既登録7件除外済み、重複解消済み）
- 各`releases[0].url == releases[0].source`（`https://alasky.cds.unistra.fr/hips-image-services/hips2fits?...&format=jpg`）
- 現行main app JS（cache `20261226-audit2518`）へ184件挿入、既存との重複0
- index cacheを`20261226-provisional184-dynamic`へ更新
- 検証：`node --check`通過、184件全てpatched JS内に存在、ローカル`HASH-*.jpg`参照0、先頭5件を実取得しimage/jpeg・SHA256がreviewedSha256と一致
- ラベル・credit・license・licenseURL・field・addedAtは元の登録エントリを保持
- AstroBin未アクセス。GitHub保存は親が1回（assets/pnmap-app-20261205-dso-host-only.js、index.html、本README、dynamic-registration.json）
