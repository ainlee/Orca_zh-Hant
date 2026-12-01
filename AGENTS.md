# Orca_zh-Hant 維護工作流程（AGENTS）

本 repo 是 **Orca 繁體中文（zh-Hant）社群漢化插件**的**正式維護工作區**。目標：以官方上游英文 `en.json` 為基準，維護完整、符合台灣用語的 zh-Hant catalog，並透過 Orca 社群插件機制發佈。

## 工作區分工（避免再搞混）

| 位置 | 角色 | 用途 |
| --- | --- | --- |
| `F:\DevProjects\Orca_zh-Hant` | **正式插件工作區** | 翻譯/TM、rebase/check、PR/合併、版本 bump、tag、社群插件發佈。新會話從這裡開始。 |
| `F:\DevProjects\OrcaADE` | **R&D / 實驗基地** | 上游追蹤、流程實驗、新工具或新專案孵化；成熟後再遷回正式工作區。 |
| `F:\DevProjects\OrcaADE\orca-zh`（或 `zh-maintenance/config.json` 指定的 repo） | **上游參考工作區** | 取得官方上游原始碼、英文 `en.json`、執行官方 localization 驗證。不是插件發佈來源。 |

> 規則：**正式維護與發佈在 Orca_zh-Hant；上游原始碼/實驗可放 OrcaADE，但由 Orca_zh-Hant 的設定指向。**

## 關鍵事實（不要違反）

- **Plugin 類型**：`manifestVersion: 2`、`execution: "data"`、`contributes.languagePacks`。
- **安裝來源**：`https://github.com/ainlee/Orca_zh-Hant.git`（安裝 key 預期為 `ainlee.zh-hant-full-patch`）。
- **完整 catalog 必須**：language pack 缺鍵會 fallback 到英文（`en`）。`locales/zh-Hant.json` 必須維持完整 catalog，不可只放差異鍵。
- **不要改內建 asset**：不要覆寫 Orca 安裝目錄內的 `zh-Hant-*.json` / `app.asar` 內容；維護方式是更新 plugin。
- **受保護字串**：Orca 會忽略部分安全/系統敏感字串（plugin validate 可能出現 "protected strings are ignored" 警告），屬預期行為。
- **翻譯基準**：一律以**官方上游英文 `en.json`** 為語意與鍵集基準。`zh.json` 或其他語系僅可參考，且必須對照英文確認；簡中轉繁不可作為最終正確性依據。
- **版本策略**：`orca-plugin.json` `version` 與 Git tag 使用 `X.Y.Z` / `vX.Y.Z`。Orca 社群目錄與 `orca plugin update` 只認 `vX.Y.Z` tag；**不要使用四段版號**。同一官方版內翻譯修補遞增第三段，commit message 註明對應 Orca 版本/修補內容。
- **社群目錄收錄**：已加 `orca-plugin` topic 的 repo 由 orca-community-plugins 自動掃描。**只 push `main` 不會更新目錄版本**；更新版本需 push 新的 `vX.Y.Z` tag。

## 重要檔案

| 檔案/目錄 | 角色 | 更新時機 |
|---|---|---|
| `orca-plugin.json` | Plugin manifest（版本、languagePack 路徑） | 每次發布都要檢查/更新 `version` |
| `locales/zh-Hant.json` | **Plugin 實際載入的繁中 catalog（canonical）** | 翻譯修補時更新 |
| `src/renderer/src/i18n/locales/zh-Hant.json` | 桌面/維護對照來源 | 與 canonical 同步 |
| `mobile/src/i18n/locales/zh-Hant.json` | 行動版語系 | 依行動版需求更新 |
| `zh-maintenance/` | **正式翻譯維護工具鏈**（TM、rebase/check/publish/scripts） | 日常維護與發佈 |
| `maintenance-legacy/` | 舊版一次性腳本封存 | 僅備查，不作為標準流程 |
| `README.md` | 安裝說明 | 流程或版本策略變更時更新 |

> 原則：**`locales/zh-Hant.json` 是插件 canonical**；`publish.mjs` 會把上游工作區產出的桌面/行動 `zh-Hant.json` 同步到插件路徑。

## 標準維護流程

### 0. 準備
- 在 `F:\DevProjects\Orca_zh-Hant` 作業。
- 確認 `zh-maintenance/config.json` 的 `repo` 指向正確的上游 Orca 工作區（預設可為 `F:/DevProjects/OrcaADE/orca-zh`）。
- 需要上游新版本時，確認上游工作區可 fetch `origin/main`。

### 1. 取得上游基準並合併翻譯（在 `zh-maintenance`）
```powershell
cd F:\DevProjects\Orca_zh-Hant\zh-maintenance
npm run rebase
npm run check
```
- `rebase`：fetch/merge 上游、以 TM 重寫 `zh-Hant.json`。
- 有缺鍵時 `rebase` exit 2，待譯清單在 `reports/needs-translation-*.json`；補 `tm/*.json` 後重跑 `rebase/check`。
- `check` 必須通過：鍵完整、佔位符/標籤、無簡體殘留。

### 2. 驗證（在上游工作區 `config.repo`）
在 `config.repo`（例如 `F:\DevProjects\OrcaADE\orca-zh`）執行官方驗證：
```powershell
node config/scripts/localization/catalog-validation/verify-localization-catalogs.mjs
node config/scripts/localization/catalog-validation/verify-mobile-localization.mjs
node config/scripts/localization/source-extraction/verify-localization-extraction.mjs
node config/scripts/localization/catalog-validation/protected-copy-keys.mjs
```
> 這些是官方上游腳本，因此在上游工作區執行；但流程由 Orca_zh-Hant 正式工作區發起與追蹤。

### 3. 提交翻譯工作區變更（上游工作區，不對官方提 PR）
- 在 `config.repo`（orca-zh）依該 repo 規則 commit 翻譯檔變更。
- **禁止** push 到 `stablyai/orca` 或對官方 repo 開 PR。
- **禁止**把 `orca-zh` commit/history 直接推到 `Orca_zh-Hant`。

### 4. 發佈到 Orca_zh-Hant（外部操作前確認）
單人維護時，**不強制開 PR**；確認檢查通過後，直接更新 `main` 並發版即可。

在 `zh-maintenance` 可用發佈腳本產出變更：
```powershell
npm run publish:zh-hant:dry   # 可選，先看會產出什麼
npm run publish:zh-hant       # 只複製指定語系檔到暫存 clone，commit 後推 i18n/zh-hant-coverage
```
- `publish.mjs` 只複製 `config.publish` 指定的桌面/行動/插件 `zh-Hant.json`，不推 `orca-zh` 歷史。
- 遠端同名分支有舊歷史時，腳本會用 `--force-with-lease` 更新發佈分支。
- **簡化流程**：可將發佈分支內容 fast-forward/合併到 `main` 後直接推送；若未來需要審查記錄或 CI，也可選擇開 PR，但不是單人維護的必要工序。

### 5. 發版（外部操作前確認）
1. 確認要發布的 catalog 已在 `main`（含 `locales/zh-Hant.json`、必要的對照檔同步）。
2. 在 `main` bump `orca-plugin.json` `version`（三段式 `X.Y.Z`）。
3. 建立 `vX.Y.Z` tag，push `main` + tag。
4. 社群目錄等待自動掃描；可到 `https://orca.dev/plugins/ainlee/Orca_zh-Hant` 確認。

> **重點**：Orca 社群市場偵測更新的條件是 `main` 上的新 `version` + 對應 `vX.Y.Z` tag；**不是 PR 本身**。

## 禁止事項

- 禁止推送/提交 `stablyai/orca`（官方 upstream）或對官方 repo 開 PR。
- 禁止把 `orca-zh` 的 commit/history 推到 `Orca_zh-Hant`。
- 禁止用簡中轉繁作為最終正確性依據；翻譯以英文 `en.json` 為基準。
- 禁止未經稽核把 OpenCC 自動轉換直接寫入 TM。
- 除 `temp/` 外不要直接刪檔；外部推送/合併前確認。

## 發版檢查清單

- [ ] `zh-maintenance`：`rebase` + `check` 通過
- [ ] 上游工作區：官方 localization 驗證通過
- [ ] `locales/zh-Hant.json`、`src/.../zh-Hant.json`、`mobile/.../zh-Hant.json` 已同步
- [ ] `orca-plugin.json` version 已更新（`X.Y.Z`）
- [ ] 要發布的變更已在 `main`（不強制經 PR）
- [ ] `orca-plugin.json` `version` 已更新為 `X.Y.Z`，且 `vX.Y.Z` tag 已 push 到正確 commit（若要社群目錄更新）
- [ ] 安裝驗證通過：`orca plugin install/update`、Settings > Language 可選、主要畫面無大量英文 fallback
