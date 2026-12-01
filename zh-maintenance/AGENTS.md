# zh-maintenance AGENTS

本目錄是 Orca zh-Hant 語系維護工具。**新會話/新 agent 先讀本檔與 [README.md](README.md)**。

## 先搞清楚兩個倉庫

| 倉庫 | 路徑 | 角色 | 注意 |
| --- | --- | --- | --- |
| `orca-zh` | `F:\DevProjects\OrcaADE\orca-zh` | 翻譯工作區，對照上游英文 `en.json` 修改/驗證 `zh-Hant.json` | `origin=stablyai/orca` 僅 fetch 上游英文基準，**禁止推送/開 PR**；`fork=ainlee/orca`、`zh-hant=ainlee/Orca_zh-Hant` 只是 remote，但**不要直接推 orca-zh commit 到 zh-hant**；也不要推可能關聯官方 PR 的 fork 分支 |
| `Orca_zh-Hant` | `https://github.com/ainlee/Orca_zh-Hant.git` | 發佈倉庫（Orca 社群外掛/語系包） | **唯一發佈目標**；由 `publish.mjs` 只複製語系檔後推送 |

兩個 repo **歷史不同、無共同祖先**。直接 `git push zh-hant HEAD:i18n/zh-hant-coverage` 會 `non-fast-forward` / unpack failed，這是錯誤作法。

## 標準流程（建議用自動化腳本，除非有高危衝突否則不需人工介入）

> **專案定位（固定）**：本專案是「繁體中文（台灣）語系社群插件」維護。**不再向官方 `stablyai/orca` 提交翻譯/程式碼，也不再開官方 PR**。回歸插件本身，專注把 `Orca_zh-Hant` 做好；符合 Orca 目前以社群插件發佈語系的模式。
>
> **單人維護簡化**：驗證通過後可直接發版；PR 僅在需要審查/CI 時選用。

### A. 一句話自動化（推薦，首選）

在 **`F:\DevProjects\Orca_zh-Hant\zh-maintenance`** 執行（把版本號換成要對齊的官方版本）：

```powershell
npm run release:align -- --version 1.4.284
```

腳本 `scripts/release-orchestrator.mjs` 會依序：
1. 檢查 `Orca_zh-Hant` 是否已存在 `v<version>`（tag/版號）；**若已存在且對應 tag 在 remote，直接結束，不重複作業**。
2. 在 `orca-zh`（`config.repo`）同步上游 `origin/main` 並執行等同 `rebase` 的合併+TM 套用（必要時會自動 `checkout --theirs` 取官方版 `en/zh-Hant` 基底再重寫）。
3. 執行 `check`，必須通過。
4. 執行 `publish` 將語系推到 `Orca_zh-Hant` 的 `i18n/<branch>`，再合併進 `main`、更新 `orca-plugin.json` 為該版本、建立 `v<version>` tag、`push origin main` 與 `push origin v<version>`（除非加 `--skip-push`）。

**何時會停下來（需要你介入）**：`orca-zh` 有非語系檔未提交；合併出現**非 `zh-Hant.json`** 的衝突（高危）；`rebase` 報出缺鍵/驗證問題（需補 `tm/*.json`、查看 `reports/needs-translation-*.json` 後重跑）；網路/權限導致 push 失敗。其他常見小狀況（僅語系/TM 變更殘留、`index.lock`、PowerShell 參數寫法）屬可自動或照錯誤訊息處理的範疇。

可選旗標：`--no-fetch`（沿用既有 fetch）、`--skip-push`（只做到本地 commit/tag，不推送）。

**新會話一句話範例**（你可直接貼給 agent）：
> 請在 `F:\DevProjects\Orca_zh-Hant\zh-maintenance` 執行 `npm run release:align -- --version <官方版本號>` 完成對齊與發版；若腳本因缺鍵或衝突中止，依輸出修正（補 `tm/*.json` 或人工處理高危衝突）後再重跑同一指令，直到成功 push `main` 與 `v<版本號>`。

### B. 手動分步（僅在需要除錯時）

1. **更新上游/合併翻譯**（在 `zh-maintenance`）：
   ```powershell
   npm run rebase      # fetch upstream、merge origin/main、用 TM 重寫 zh-Hant
   npm run check       # 必須通過
   ```
   有缺鍵時 `rebase` exit 2，待譯清單在 `reports/needs-translation-*.json`。補 `tm/*.json` 後重跑 `rebase/check`。
2. **提交 orca-zh 翻譯變更**（在 `orca-zh`）：依該 repo 規則 commit；**不要推官方 origin/fork，不對官方 repo 開 PR**。
3. **發佈到 Orca_zh-Hant**：`npm run publish:zh-hant`（或先 `publish:zh-hant:dry`）。必要時再手動合併 `i18n` 分支到 `main`、改 `orca-plugin.json`、打 `vX.Y.Z` tag 並 push。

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
