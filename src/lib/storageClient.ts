import type {
  AppSettings,
  BackupPayload,
  FocusSession,
  MemoItem,
  PlatformInfo,
  TodoItem,
  WorkspaceData,
} from "../types/models";

const LOCAL_KEY = "todo_desktop_v3_companion";

const DEFAULT_SETTINGS: AppSettings = {
  theme: "linen",
  compact: false,
  alwaysOnTop: true,
  closeToTray: false,
  launchAtLogin: false,
  opacity: 0.98,
  windowMode: "side",
  activeView: "today",
  focusMinutes: 25,
};

function readLocalFallback(): WorkspaceData {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return { todos: [], memos: [], sessions: [], settings: { ...DEFAULT_SETTINGS } };
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    return {
      todos: Array.isArray(parsed.todos) ? parsed.todos : [],
      memos: Array.isArray(parsed.memos) ? parsed.memos : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return { todos: [], memos: [], sessions: [], settings: { ...DEFAULT_SETTINGS } };
  }
}

function writeLocalFallback(patch: Partial<WorkspaceData>): void {
  try {
    const cur = readLocalFallback();
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch {
    // Ignore storage quota issues in browser preview mode
  }
}

export const desktopClient = {
  isElectron(): boolean {
    return Boolean(window.todoAPI);
  },

  async getPlatformInfo(): Promise<PlatformInfo> {
    if (window.todoAPI) return window.todoAPI.getPlatformInfo();
    return { platform: "web", version: "3.1.0", dataDir: "localStorage" };
  },

  async loadWorkspace(): Promise<WorkspaceData> {
    if (window.todoAPI) return window.todoAPI.loadWorkspace();
    return readLocalFallback();
  },

  async saveTodos(todos: TodoItem[]): Promise<void> {
    if (window.todoAPI) return window.todoAPI.saveTodos(todos);
    writeLocalFallback({ todos });
  },

  async saveMemos(memos: MemoItem[]): Promise<void> {
    if (window.todoAPI) return window.todoAPI.saveMemos(memos);
    writeLocalFallback({ memos });
  },

  async saveSessions(sessions: FocusSession[]): Promise<void> {
    if (window.todoAPI) return window.todoAPI.saveSessions(sessions);
    writeLocalFallback({ sessions });
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    if (window.todoAPI) return window.todoAPI.saveSettings(settings);
    writeLocalFallback({ settings });
  },

  async importLegacyDesktopTodo() {
    if (window.todoAPI) return window.todoAPI.importLegacyDesktopTodo();
    return { imported: false, todos: 0, memos: 0, sessions: 0 };
  },

  async exportBackup(payload: BackupPayload): Promise<{ canceled: boolean; filePath?: string }> {
    if (window.todoAPI) return window.todoAPI.exportBackupDialog(payload);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `todo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    return { canceled: false, filePath: a.download };
  },

  async importBackup(): Promise<{ canceled: boolean; error?: string; data?: BackupPayload }> {
    if (window.todoAPI) return window.todoAPI.importBackupDialog();
    return { canceled: true, error: "데스크톱 앱 환경에서 지원됩니다." };
  },

  async exportMarkdown(defaultName: string, markdown: string): Promise<{ canceled: boolean; filePath?: string }> {
    if (window.todoAPI) return window.todoAPI.exportMarkdownDialog(defaultName, markdown);
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = defaultName.endsWith(".md") ? defaultName : `${defaultName}.md`;
    a.click();
    URL.revokeObjectURL(url);
    return { canceled: false, filePath: a.download };
  },

  async notify(title: string, body: string): Promise<void> {
    if (window.todoAPI) {
      await window.todoAPI.notify(title, body);
    } else if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  },
};
