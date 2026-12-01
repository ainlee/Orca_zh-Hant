import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { loadTM, saveTM } from '../lib/tm.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
const reports = join(root, 'reports')

const enToZh = JSON.parse(readFileSync(join(reports, 'translations-en-zh.json'), 'utf8'))

// 依鍵覆寫：沿用舊英中對照的建議，但有問題的譯法在此修正
const keyOverrides = {
  'bots.items.ask.change': '變更',
  'bots.templates.issue-triage.events.issue-opened.trigger': '當議題被開啟時',
  'bots.groups.moreCount_one': '另外 {{count}} 個',
  'session.tabBar.needYou_one': '{{count}} 個需要你處理',

  // 英文來源已變更，舊譯文缺少佔位符或語意不符
  'auto.components.settings.serverList.updateAll': '全部更新',
  'auto.components.automations.externalScope.uncheckedHost': '無法檢查 {{host}}',
  'auto.components.automations.externalScope.uncheckedHostCount_one': '無法檢查 {{count}} 台主機',
  'auto.components.automations.externalScope.uncheckedHostCount_other': '無法檢查 {{count}} 台主機',
  'components.managed-runtime.checkingDetail': '正在驗證 {{agent}}…',
  'components.orchestration.workerAutoClose.bannerRunning': '完成後 {{minutes}} 分鐘關閉',

  // 英文內容已更新（上游改寫），重新對譯
  'browser.reopenOnServer.action': '在伺服器上開啟',
  'browser.reopenOnServer.pending': '正在開啟…',
  'browser.reopenOnServer.caveat': '會在伺服器上以此頁面最後的網址開啟。登入狀態可能不同。',
  'settings.browser.passwords.deleteAllConfirmDescription': '{{profile}} 設定檔中所有已儲存的密碼、筆記與「絕不儲存」網站都會被永久刪除。此操作無法復原。',
  'settings.bots.tools.details.authHint': '若伺服器需要瀏覽器登入，「登入」會在其原生檢查後出現。',
  'auto.components.NewWorkspaceComposerCard.addSshHostHint': '透過 SSH 連線',
  'auto.components.NewWorkspaceComposerCard.addRemoteOrcaServerHint': '另一台電腦上的 Orca',
  'auto.components.TaskPage.eec0c5c079': '搜尋…',
  'auto.components.sidebar.AddRepoHostSelector.addSshHostDetail': '透過 SSH 連線至電腦。',
  'auto.components.sidebar.AddRepoHostSelector.addRemoteServerDetail': '另一台電腦上的 Orca，無須 SSH。',
  'auto.components.sidebar.AddRemoteHostDialog.serverDescription': '與同一網路上另一台電腦的 Orca 配對。',
  'auto.components.sidebar.AddWslHostFormPanel.descriptionMoveFromSidebar': 'Git、檔案與終端機會以原生 Linux 方式運作。既有的 WSL 專案會留在 Windows，直到你在專案選單中選擇「移至 … 主機」。',
  'auto.components.sidebar.AddWslHostFormPanel.descriptionAutoMove': 'Git、檔案與終端機會以原生 Linux 方式運作。WSL 專案在終端機閒置後會移到此處。',
  'auto.components.sidebar.wslHostRemoval.pending': 'Orca 尚未移除此主機：{{value0}}。請再次移除以重試；若 Orca 仍無法停止其伺服器，仍會移除主機。或連線至此主機以保留它。',
  'auto.components.settings.appearance.search.81ef5abc2f': '從狀態列開啟資源管理員，以檢視 CPU、記憶體、終端機工作階段和工作區磁碟用量。',
  'auto.components.settings.managedServers.outcome.live': '未完成：此伺服器上的終端機或聊天仍在執行。請關閉它們後重試。',
  'auto.components.settings.wslHostsExperimental.description': '在 WSL 2 發行版內執行 Orca 的伺服器，讓 git、檔案和終端機以原生 Linux 方式運作。',
  'auto.components.settings.wslHosts.description': 'Orca 在每個發行版內執行伺服器。若要啟動已停止的發行版，請按一下「啟動」、開啟終端機，或在此連線。',
  'auto.components.settings.wslHosts.notStartedAsWslHost': '此伺服器是由 SSH 主機啟動，因此無法將專案移到此處。請重新以 WSL 主機方式啟動以修正。',
  'auto.components.settings.wslHosts.restartAsWslHost.description': '結束 {{host}} 上所有終端機與代理程式（包含 SSH 主機開啟的項目），然後以 WSL 主機身分重新啟動 Orca 的伺服器。',
  'auto.components.editor.RichMarkdownDocLinkMenu.e17b987473': '↑↓ 導覽  ↵ 選擇  esc 關閉',
  'components.native-chat.workerDock.commandOutputPending': '尚無輸出。',
  'components.settings.nativeChat.promptSuggestionsCopy': 'Claude 或 Codex 回覆後，它對你下一則訊息的猜測會顯示在空白的訊息框中。按 Tab 即可使用。每次猜測都是一次額外請求，會計入該代理程式的用量。',
  'components.managed-runtime.external': '使用你自己的 {{agent}}',
  'components.managed-runtime.extracting': '正在解壓縮 {{agent}}…',
  'components.managed-runtime.verifying': '正在驗證…',
  'components.orchestration.workerAutoClose.bannerFinished': '已完成 · {{countdown}}後關閉',
  'components.orchestration.workerAutoClose.bannerFinishedStatus': '工作者已完成 · 即將關閉',
  'resourceManager.owner.privateBytes': '由 Orca、瀏覽器、代理程式與終端機佔用',
  'bots.access.reachSlack': '以 {{name}} 的身分在 Slack 發文',
  'bots.items.comment.replyOrPick': '回覆或選擇一個選項',

  // 行動版：上游改寫或大小寫調整
  'webShell.shellStateScreen.isolationUnavailableAndroid': 'Orca 需要 Android System WebView 或 Chrome 99 及以上版本。請在 Play 商店中更新，或在「開發人員選項 > WebView 實作」中選擇較新的版本。',
  'worktree.hostWorkspaceListStates.loadFailed': '無法載入工作區',
  'components.hostOfflineBanner.offline': '無法連線至 {{host}}',
  'components.hostOfflineBanner.asOf': '截至 {{time}}',
  'session.activeContent.noTabs': '沒有開啟的分頁',
  'session.workerAutoClose.running': '完成後 2 分鐘關閉',
  'session.workerAutoClose.finished': '{{countdown}}後關閉',
  'sourceControl.header.refresh': '重新整理',
  'bots.google.headline.ended': 'Google 存取已結束。',
  'automations.botTarget.resultsToThread': '事件的討論串',
  'agentHistory.panel.title': '代理程式歷程',
  'agentHistory.worktreeNavigationActions.agentSessionHistory': '代理程式歷程',
  'navigation.hostStackScreens.agentSessionHistory': '代理程式歷程',

  // 覆核修正：語意錯誤、遺漏語氣詞與用詞一致性
  'statusBar.attention.open': '開啟',
  'statusBar.attention.updatesCount_other': '{{count}} 個更新',
  'bots.templates.release.name': '發行準備情況',
  'bots.templates.security-check.events.pr-merged.trigger': '當 PR 合併時',
  'bots.templates.support.schedules.unanswered.when': '平日 上午 9 點至下午 5 點，每 2 小時',
  'bots.templates.bug-intake.name': '錯誤回報受理',
  'auto.components.PullRequestPage.diffUnified': '統一'
}

for (const label of ['desktop', 'mobile']) {
  const need = JSON.parse(readFileSync(join(reports, `needs-translation-${label}.json`), 'utf8'))
  const suggest = JSON.parse(readFileSync(join(reports, `suggest-${label}.json`), 'utf8'))
  const tmPath = join(root, config.tmDir, `${label}.zh-Hant.json`)
  const tm = loadTM(tmPath)

  const warnings = []
  let applied = 0
  for (const [key, english] of Object.entries(need)) {
    const zh = keyOverrides[key] ?? enToZh[english] ?? suggest[key]
    if (!zh) {
      warnings.push(key)
      continue
    }
    tm.set(key, zh)
    applied++
  }
  for (const [key, zh] of Object.entries(keyOverrides)) {
    if (!(key in need) && tm.has(key)) {
      tm.set(key, zh)
      applied++
    }
  }

  saveTM(tmPath, tm)
  console.log(`${label}: 套用 ${applied} 筆，待補 ${warnings.length}`)
  for (const key of warnings) console.log('  [未翻譯]', key)
  if (warnings.length) process.exitCode = 1
}
