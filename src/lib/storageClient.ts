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
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      let settled = false;

      const finish = (result: { canceled: boolean; error?: string; data?: BackupPayload }) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };

      input.addEventListener("cancel", () => finish({ canceled: true }));
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        if (!file) {
          finish({ canceled: true });
          return;
        }
        try {
          const text = await file.text();
          const parsed = JSON.parse(text) as Partial<BackupPayload>;
          if (!Array.isArray(parsed.todos) || !Array.isArray(parsed.memos)) {
            finish({ canceled: false, error: "올바른 TODO 백업 JSON 파일이 아니에요." });
            return;
          }
          finish({
            canceled: false,
            data: {
              app: parsed.app ?? "TODO",
              version: parsed.version ?? "3.1.0",
              exported_at: parsed.exported_at ?? new Date().toISOString(),
              todos: parsed.todos,
              memos: parsed.memos,
              focus_sessions: Array.isArray(parsed.focus_sessions) ? parsed.focus_sessions : [],
            },
          });
        } catch {
          finish({ canceled: false, error: "백업 파일을 읽지 못했어요." });
        }
      });

      input.click();
    });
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
