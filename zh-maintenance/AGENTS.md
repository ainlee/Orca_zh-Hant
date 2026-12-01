# zh-maintenance AGENTS

本目錄是 Orca zh-Hant 語系維護工具。**新會話/新 agent 先讀本檔與 [README.md](README.md)**。

## 先搞清楚兩個倉庫

| 倉庫 | 路徑 | 角色 | 注意 |
| --- | --- | --- | --- |
| `orca-zh` | `F:\DevProjects\OrcaADE\orca-zh` | 翻譯工作區，對照上游英文 `en.json` 修改/驗證 `zh-Hant.json` | `origin=stablyai/orca` 僅 fetch 上游英文基準，**禁止推送/開 PR**；`fork=ainlee/orca`、`zh-hant=ainlee/Orca_zh-Hant` 只是 remote，但**不要直接推 orca-zh commit 到 zh-hant**；也不要推可能關聯官方 PR 的 fork 分支 |
| `Orca_zh-Hant` | `https://github.com/ainlee/Orca_zh-Hant.git` | 發佈倉庫（Orca 社群外掛/語系包） | **唯一發佈目標**；由 `publish.mjs` 只複製語系檔後推送 |

兩個 repo **歷史不同、無共同祖先**。直接 `git push zh-hant HEAD:i18n/zh-hant-coverage` 會 `non-fast-forward` / unpack failed，這是錯誤作法。

## 標準流程

> **專案定位（固定）**：本專案是「繁體中文（台灣）語系社群插件」維護。**不再向官方 `stablyai/orca` 提交翻譯/程式碼，也不再開官方 PR**。回歸插件本身，專注把 `Orca_zh-Hant` 做好；符合 Orca 目前以社群插件發佈語系的模式。

1. **更新上游/合併翻譯**（在 `zh-maintenance`）：
   ```powershell
   npm run rebase      # fetch upstream、merge origin/main、用 TM 重寫 zh-Hant
   npm run check       # 必須通過：鍵完整、佔位符/標籤、無簡體殘留
   ```
   有缺鍵時 `rebase` exit 2，待譯清單在 `reports/needs-translation-*.json`。補 `tm/*.json` 後重跑 `rebase/check`。
2. **提交 orca-zh 翻譯變更**（在 `orca-zh`）：依該 repo 規則 commit；**不要推官方 origin/fork，不對官方 repo 開 PR**。`orca-zh` 僅作本機翻譯工作區。
3. **發佈到 Orca_zh-Hant**（在 `zh-maintenance`，外部操作前確認）：
   ```powershell
   npm run publish:zh-hant:dry   # 可選
   npm run publish:zh-hant
   ```
   `publish.mjs` 只複製 `config.publish` 指定的桌面/行動/插件 `zh-Hant.json` 到暫存 clone，commit 後推 `i18n/zh-hant-coverage`。遠端同名分支有舊歷史時會用 `--force-with-lease` 更新發佈分支。
4. **開 PR 並合併**：`ainlee/Orca_zh-Hant` `i18n/zh-hant-coverage -> main`。確認後合併；可用 `gh pr create` / `gh pr merge --merge`。
5. **若要讓 Orca 社群市場偵測新版本**（僅在需要發布 plugin 版本時）：在 `Orca_zh-Hant` 更新 `orca-plugin.json` `version`、建立 `vX.Y.Z` tag、push `main` + tag。**僅合併 main 不會讓社群目錄/`orca plugin update` 看到新版本**。版本/tag 規則以 `Orca_zh-Hant` 的 [AGENTS.md](https://github.com/ainlee/Orca_zh-Hant/blob/main/AGENTS.md) 為準；此步驟執行前確認。

## 禁止事項

- 禁止推送/提交 `stablyai/orca`（origin）或對官方 repo 開 PR；不再送翻譯回官方倉庫。
- 禁止推 `ainlee/orca` fork 上可能關聯官方 PR 的分支（會誤更新官方 PR）。需要 fork 備份時，僅用不關聯官方 PR 的新分支名，且先確認 `gh pr list --repo stablyai/orca --head ainlee:<branch>` 無結果。
- 禁止把 `orca-zh` 的 commit/history 推到 `Orca_zh-Hant`。
- 禁止用簡中轉繁作為最終正確性依據；翻譯以英文 `en.json` 為基準。
- 禁止未經稽核把 OpenCC 自動轉換直接寫入 TM。
- 除 `temp/` 外不要直接刪檔；外部推送/合併前確認。

## 重要檔案

- `config.json`：路徑、publish 目標、例外規則、translationPolicy。
- `tm/*.json`：翻譯記憶庫，最重要資產。
- `scripts/publish.mjs`：唯一發佈入口；只複製 `config.publish` 指定的語系檔。
- `reports/`：rebase 產生的待譯/檢查報告。
