import { contextBridge, ipcRenderer } from "electron";
import type {
  AppSettings,
  BackupPayload,
  FocusSession,
  MemoItem,
  TodoDesktopAPI,
  TodoItem,
} from "../src/types/models";

const api: TodoDesktopAPI = {
  getPlatformInfo: () => ipcRenderer.invoke("app:platform-info"),
  loadWorkspace: () => ipcRenderer.invoke("store:load"),
  saveTodos: (todos: TodoItem[]) => ipcRenderer.invoke("store:save-todos", todos),
  saveMemos: (memos: MemoItem[]) => ipcRenderer.invoke("store:save-memos", memos),
  saveSessions: (sessions: FocusSession[]) => ipcRenderer.invoke("store:save-sessions", sessions),
  saveSettings: (settings: AppSettings) => ipcRenderer.invoke("store:save-settings", settings),
  importLegacyDesktopTodo: () => ipcRenderer.invoke("store:import-legacy"),
  exportBackupDialog: (payload: BackupPayload) => ipcRenderer.invoke("dialog:export-backup", payload),
  importBackupDialog: () => ipcRenderer.invoke("dialog:import-backup"),
  exportMarkdownDialog: (defaultName: string, markdown: string) =>
    ipcRenderer.invoke("dialog:export-markdown", defaultName, markdown),
  notify: (title: string, body: string) => ipcRenderer.invoke("app:notify", title, body),
  windowMinimize: () => ipcRenderer.invoke("window:minimize"),
  windowSnapToSide: () => ipcRenderer.invoke("window:snap-side"),
  windowToggleSizeMode: () => ipcRenderer.invoke("window:toggle-size-mode"),
  windowClose: () => ipcRenderer.invoke("window:close"),
  onTrayQuickAction: (cb) => {
    const handler = (_event: Electron.IpcRendererEvent, action: string) => cb(action);
    ipcRenderer.on("tray:quick-action", handler);
    return () => ipcRenderer.removeListener("tray:quick-action", handler);
  },
};

contextBridge.exposeInMainWorld("todoAPI", api);
