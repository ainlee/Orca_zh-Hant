# Orca 繁體中文語系維護工具

這套工具把本次「補齊 zh-Hant 語系」的結果沉澱成可重複執行的資產。官方本體每次升級後，重新執行一次 `refresh` 就能把新版英文catalog 合併進來、保留我們校過的譯文，並直接套用到本機正式安裝版。

## 核心概念

- **翻譯基準（必須）**：一律以**官方上游原始語系檔英文 `en.json`** 為語意與鍵集基準（桌面 `src/renderer/src/i18n/locales/en.json`、行動 `mobile/src/i18n/locales/en.json`）。`zh.json`/其他語系僅可作為術語參考，不可直接覆蓋語意；即使參考採用，仍須逐鍵確認與英文原文一致。簡體中文可能落後、漏譯或語意偏移，**「簡中轉繁」不得作為最終正確性依據**。
- **翻譯記憶庫（TM）**：`tm/desktop.zh-Hant.json`、`tm/mobile.zh-Hant.json`，是 `key → 繁中譯文` 的平坦對照表，所有我們修正過的用字都保存在這裡。
- **合併優先順序**：TM（我們校過的）→ 官方新版 `zh-Hant.json` → 現有檔 → 列為待譯。TM 寫入前必須對照英文 `en.json` 確認語意；自動轉換產物不得未經稽核直接寫入 TM。
- **先合併上游程式碼**：`rebase` 會先 `git merge origin/main`，讓 `en.json` 與程式碼裡的 inline default 保持一致（只改 catalog 會被官方 extraction 驗證擋下）。語系檔衝突時以官方版為基底，再用 TM 重寫。
- **等長補丁**：正式版的語系檔在 `app.asar.unpacked/`，但 asar header 記錄了檔案大小。工具會把新語系 minify 後補空白到**完全等長**再寫入，因此不必重打包 asar、不會動到 native 模組。（已確認該 app 的 asar integrity fuse 為關閉。）
- **只補安裝版實際會用到的鍵**：以安裝版語系檔的鍵集為準，逐鍵套用 `repo 譯文 → TM → 安裝版原值`。新版上游新增、但目前安裝版程式碼還沒用到的鍵不會硬塞進去，避免撐爆檔案；官方隨安裝版附上、repo 還沒有的中文譯文則由 TM 保留。
- **檔名 hash 會變**：正式版升級後語系檔名（例如 `zh-Hant-yO9GbLbt.json`）會不同，`apply` 會自動發現，不用手動改設定。

## 目錄

```
zh-maintenance/
├─ config.json                 路徑與例外規則（含 publish 目標）
├─ tm/                         翻譯記憶庫（最重要，請務必保留）
├─ lib/                        共用模組
├─ scripts/
│  ├─ bootstrap-tm.mjs         從現有成果建立 TM（只需跑一次）
│  ├─ status.mjs               查看現況
│  ├─ rebase.mjs               抓取上游並合併語系
│  ├─ check.mjs                驗證缺鍵／佔位符／標記／簡體字
│  ├─ apply.mjs                套用到正式安裝版
│  ├─ publish.mjs              發佈到 ainlee/Orca_zh-Hant
│  └─ refresh.mjs              一鍵：rebase → check → apply
├─ reports/                    待譯清單
└─ backups/                    套用前的語系檔備份
```

## 日常使用

```powershell
cd F:\DevProjects\OrcaADE\zh-maintenance
npm run refresh
```

`refresh` 會依序做：

1. `git fetch origin main` 並合併上游（連程式碼），語系檔衝突時以官方為基底
2. 以 TM 優先合併，寫回 repo 的桌面／行動 `zh-Hant.json`
3. 驗證（缺鍵、多餘鍵、`{{...}}` 佔位符、`<tag>` 標記、opencc 簡體字）
4. 備份並套用到正式安裝版、清快取、重開 Orca

若真的出現「新語系比原檔大、等長補丁放不下」，`apply` 會明確報錯；確認風險後可用 `npm run apply -- --allow-grow` 讓檔案變大（會先備份）。一般情況不必用。

若官方新增了我們沒有譯文的鍵，`rebase` 會以 exit code 2 中止，並把清單寫到 `reports/needs-translation-*.json`。翻譯後把譯文加進對應的 `tm/*.json`，再跑一次 `npm run refresh` 即可。

## 個別指令

```powershell
npm run status              # 現況總覽
npm run rebase              # 只更新 repo 語系（不改正式版）
npm run rebase -- --no-fetch # 用目前已 fetch 的上游版本重算
npm run rebase -- --commit   # 驗證通過時自動 commit
npm run check               # 只驗證
npm run apply               # 只套用到正式版（會重開 Orca）
npm run apply -- --dry-run  # 只看會改什麼
npm run apply -- --no-restart
npm run publish:zh-hant:dry # 只建立 zh-Hant 發佈 commit，不推送
npm run publish:zh-hant     # 發佈 zh-Hant.json 到 ainlee/Orca_zh-Hant
```

## 已知例外（寫在 `config.json`）

- `components.native-chat.sideChat.argumentHint`：英文是 `<question>`，我們（與官方 `zh.json`）譯為 `<問題>`。它是輸入提示文字，不是 HTML 標記。
- `diagnostics.troubleshootCommonIssues.vpnTitle`：「干擾」是正確繁體，opencc 會誤轉為「幹擾」，已加入忽略清單。
- opencc 會把台灣合法用法「台／准／游／了／表／面／系」也轉換，這些列在 `legalOpenccChars`，不視為簡體。

## 發佈目標（固定）

- 翻譯來源工作區：`config.repo`（預設 `F:/DevProjects/OrcaADE/orca-zh`）。
- **只發佈到**：`config.publish.repoUrl`（預設 `https://github.com/ainlee/Orca_zh-Hant.git`）。
- **不要推送官方 `origin`（stablyai/orca）**；`origin` 僅用於抓取上游。
- `publish.mjs` 會暫存 clone `Orca_zh-Hant`，只複製 `config.publish` 指定的桌面/行動/插件 `zh-Hant.json`，commit 後推送到 `publish.branch`。這可避免 `orca-zh` 內含上游歷史/partial clone 物件造成直接推送失敗。
- 發佈分支若已有舊遠端歷史，`publish.mjs` 會用 `--force-with-lease` 更新（發佈內容以 zh-maintenance 產出為準）。
- 單人維護時，確認檢查通過後可將發佈變更直接併入 `main` 並推送，**不強制開 PR**；需要審查記錄/CI 時再開 PR。
- **Orca 社群市場偵測新版本的條件是 `main` 上的新 `orca-plugin.json` version + 對應 `vX.Y.Z` tag**，不是 PR。需要市場更新時，在 `Orca_zh-Hant` 更新版本、打 `vX.Y.Z` tag、push `main` + tag（見該 repo AGENTS）。
- 推送前仍應先 `npm run check`；外部推送屬離開本機操作，執行前需確認。

## 注意事項

- `apply` 會關閉並重開正式版 Orca；執行前請先保存工作。
- 備份放在 `backups/`，要還原直接把備份檔複製回 `config.json` 的 `installedApp.catalogGlob` 所指位置即可。
- repo（`orca-zh`）的分支是 `i18n/zh-hant-coverage`；翻譯發佈以 `ainlee/Orca_zh-Hant` 為準，不推官方 upstream。
- 手機語系雖然你已排除，但工具仍一併維護，以確保 repo 的官方驗證不會因缺鍵失敗。
- Windows 的 `core.autocrlf=true` 會把 `protected-copy-keys.json` 從 LF 轉成 CRLF，讓官方驗證誤判 stale。本機已在 `orca-zh/.git/info/attributes` 加 `text eol=lf`（本機設定，不進版控）；若驗證又出現 stale，把該檔重新存成 LF 即可。
