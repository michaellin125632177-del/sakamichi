# sakamichidb.com 開發說明

坂道系列（乃木坂46、日向坂46、櫻坂46、欅坂46、青葉坂46）的選拔名單與成員資料庫網站。
站長用繁體中文溝通，回報也請用繁體中文。

## 合併與部署流程（站長已同意，不用每次再問）

改完程式後，照這個順序自己做完：

1. 跑 `node tests/run.js`，**全部通過**才往下走；有沒過的先修，修不好就停下來回報。
2. 推到工作分支，開 PR 到 `main`，說明寫清楚改了什麼、刻意沒動什麼。
3. **直接合併 PR**（merge commit），不用等站長按。
4. 等 `main` 上的 `deploy` 檢查成功，再回報站長「已上線」。

例外，遇到這些情況先停下來問站長，不要合併：

- 測試沒全過
- 有合併衝突
- 除了下面說的 Cloudflare 預覽檢查以外，還有其他檢查失敗
- 會刪掉或覆蓋既有資料（例如成員的生日、入團日、畢業日不一致時，**保留原值**，列出來給站長決定）

### 已知會紅、可以忽略的檢查

PR 分支上的「Workers Builds: sakamichi」一直是失敗的（Cloudflare 對 PR 分支的預覽建置），
合併進 `main` 後同一個檢查就會成功。這不是 PR 的問題，不用修，也不影響合併。

## 專案結構

- 整個網站就是一個 `index.html`（HTML＋CSS＋JS 都在裡面），沒有建置步驟
- 資料存在 Firebase Firestore；`index.html` 裡的 `nogiBase`、`hinataBase` 等陣列是內建的基礎資料
  - 新增單曲到基礎資料後，線上要用管理員帳號按「📤 匯入所有基礎資料」才會寫進 Firestore
- `memberDB` 是內建成員名冊，欄位：`bday` `joined` `gen` `grad` `ig` `home` `ht` `blood` `nick` `pen`（應援色）`kana` `roma`
  - 名冊裡的資料會被 Firestore 的 `members` 集合覆蓋（站長在網站上編輯的內容）
- `firestore.rules` 只是版控副本，改了不會生效，要到 Firebase Console 貼上
- `tests/`：Playwright 測試，假 Firebase，不碰正式資料，說明在 `tests/README.md`
