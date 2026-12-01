import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = "F:/DevProjects/OrcaADE/zh-maintenance";
function load(p){ try{ return JSON.parse(readFileSync(p,"utf8")); }catch{ return {}; } }
function save(p,obj){
  const keys = Object.keys(obj).sort((a,b)=>a.localeCompare(b));
  const out = {};
  for(const k of keys) out[k]=obj[k];
  writeFileSync(p, JSON.stringify(out,null,2)+"\n","utf8");
}

// desktop
const dPath = join(root,"tm","desktop.zh-Hant.json");
const d = load(dPath);
Object.assign(d, {
  "settings.general.confirmations.chat": "刪除聊天",
  "auto.components.sidebar.AddWslHostFormPanel.descriptionMoveFromSidebar": "Orca 會在該發行版內執行伺服器，因此 Git、檔案與終端機會以原生 Linux 方式運作。你透過 \\\\wsl.localhost 開啟的此發行版中的專案，在從側邊欄選單移動前會留在這台電腦上。Windows 磁碟機上的專案（/mnt/…）也會留在這裡。你可以隨時從側邊欄將已移動的專案移回。",
  "auto.components.sidebar.AddWslHostFormPanel.descriptionAutoMove": "Orca 會在該發行版內執行伺服器，因此 Git、檔案與終端機會以原生 Linux 方式運作。你透過 \\\\wsl.localhost 開啟的此發行版中的專案，在終端機閒置後會自動移到此主機。Windows 磁碟機上的專案（/mnt/…）會留在這台電腦上。你可以隨時從側邊欄將已移動的專案移回。",
  "auto.components.settings.managedServers.row.forceUpdateUncounted": "Orca 無法計算此主機上的終端機數量。僅在該處沒有終端機守護程式執行時才會繼續更新，且 Orca 伺服器自行啟動的任何終端機都會結束。",
  "auto.components.settings.wslHosts.notStartedAsWslHost": "此主機的伺服器並非由 WSL 主機啟動，而是由 SSH 主機啟動，因此無法將專案移到此處。請重新以 WSL 主機方式啟動以修正。",
  "auto.components.settings.wslHosts.restartAsWslHost.button": "以 WSL 主機重新啟動",
  "auto.components.settings.wslHosts.restartAsWslHost.title": "要以 WSL 主機重新啟動嗎？",
  "auto.components.settings.wslHosts.restartAsWslHost.description": "這會結束在 {{host}} 上執行的所有終端機與代理程式，包含由 SSH 主機在此處開啟的項目。之後 Orca 會以 WSL 主機身分重新啟動其伺服器，專案才能移到此處。",
  "auto.components.settings.wslHosts.restartAsWslHost.cancel": "取消",
  "auto.components.settings.wslHosts.restartAsWslHost.action": "結束終端機並重新啟動",
  "components.native-chat.composer.noBots": "沒有機器人",
  "components.native-chat.composer.noBotsMatch": "沒有符合「{{query}}」的機器人",
  "components.native-chat.composer.botCount_one": "{{count}} 個機器人",
  "components.native-chat.composer.botCount_other": "{{count}} 個機器人",
  "components.native-chat.composer.fileCount_one": "{{count}} 個檔案",
  "components.native-chat.composer.fileCount_other": "{{count}} 個檔案",
  "components.native-chat.composer.recent": "最近使用",
  "components.native-chat.agentMessage.row.forItems": "針對",
  "components.native-chat.queuedMessages.queuedCount_one": "已排入 {{count}} 則",
  "components.native-chat.queuedMessages.queuedCount_other": "已排入 {{count}} 則",
  "wslMove.refusal.hostLaunchUnproven": "{{distro}} 中的 Orca 伺服器執行的是此版本的 Orca，但無法接收這些專案，因此更新也無幫助。它可能是在 WSL 主機以外的方式啟動，例如由 SSH 主機啟動。請在設定中移除 {{distro}} 主機，然後重新新增。",
  "wslMove.refusal.hostNotWslLaunched": "{{distro}} 中的 Orca 伺服器並非以 WSL 主機方式啟動（通常是由該發行版的 SSH 主機啟動），因此無法接收這些專案。更新無效。請在設定中對 {{distro}} 主機選擇「以 WSL 主機重新啟動」，再試一次。",
  "bots.slack.setup.preview.label": "在 Slack 中提及 @{{name}} 即可向它提問。",
  "bots.slack.setup.preview.now": "剛剛",
  "bots.slack.setup.preview.you": "你",
  "bots.slack.setup.preview.ask": "<mention/> 摘要這個討論串",
  "bots.slack.setup.preview.reply": "收到。",
  "bots.github.setup.preview.label": "在議題或 Pull Request 中提及 {{command}} 即可詢問 {{name}}。例如「{{command}} {{ask}}」，{{name}} 會回覆「{{reply}}」。",
  "bots.github.setup.preview.commented": "已評論於剛剛",
  "bots.github.setup.preview.ask": "請審閱這個 PR",
  "bots.github.setup.preview.bot": "機器人",
  "bots.github.setup.preview.reply": "收到。",
  "bots.groups.peerReadItems": "{{bot}} 已讀取其項目的更新",
  "bots.chats.delete": "刪除聊天",
  "bots.chats.open": "開啟",
  "bots.chats.actions": "聊天操作",
  "bots.items.comment.replyingToShow": "正在回覆：{{question}}。顯示問題",
  "bots.items.comment.showQuestion": "顯示問題",
  "bots.items.view.loading": "正在載入項目…",
  "bots.items.ask.heldCount_one": "還有 {{count}} 則回覆尚未送出",
  "bots.items.ask.heldCount_other": "還有 {{count}} 則回覆尚未送出",
  "bots.items.ask.sendHeld": "立即送出",
  "chats.delete.updateHost": "請更新 {{host}} 以刪除聊天",
  "chats.delete.failed": "無法刪除該聊天",
  "chats.delete.undone": "此動作無法復原。",
  "chats.delete.title": "要刪除這個聊天嗎？",
  "chats.delete.descriptionHost": "將從 {{host}} 上永久刪除，無法復原。",
  "chats.delete.action": "刪除",
  "chats.delete.groupRoom": "無法刪除群組聊天室的聊天",
  "chats.delete.workerOwed": "仍有協作任務在等待此聊天",
  "chats.delete.home": "無法刪除受管理代理程式的主聊天室"
});
save(dPath,d);
console.log("desktop patched", Object.keys(d).length);

// mobile
const mPath = join(root,"tm","mobile.zh-Hant.json");
const m = load(mPath);
Object.assign(m, {
  "chat.agentMessage.row.forItems": "針對",
  "bots.section.reorderTitle": "重新排序機器人",
  "bots.section.reorder": "重新排序…",
  "bots.groups.peerReadItems": "{{bot}} 已讀取其項目的更新"
});
save(mPath,m);
console.log("mobile patched", Object.keys(m).length);
